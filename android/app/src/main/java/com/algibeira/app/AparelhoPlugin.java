package com.algibeira.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Build;
import android.os.CancellationSignal;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.DocumentsContract;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
import android.view.WindowManager;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Locale;

/** O que o WebView não faz sozinho: digital, voz, pasta de backup, impressão, widget e o que chega de outros apps. */
@CapacitorPlugin(name = "Aparelho")
public class AparelhoPlugin extends Plugin {
    private static final int LIMITE = 12 * 1024 * 1024;
    /** pedido que chegou de fora (atalho, bloco rápido, widget ou "Compartilhar") e o app ainda não leu */
    private static JSObject pedido;
    private static AparelhoPlugin vivo;
    private TextToSpeech voz;

    @Override
    public void load() {
        vivo = this;
    }

    @Override
    protected void handleOnDestroy() {
        if (voz != null) voz.shutdown();
        if (vivo == this) vivo = null;
    }

    /** Lê o texto de uma foto (cupom, recibo) com o leitor do próprio Android. A foto não sai do aparelho. */
    @PluginMethod
    public void lerFoto(PluginCall call) {
        try {
            byte[] b = Base64.decode(call.getString("base64", ""), Base64.DEFAULT);
            android.graphics.Bitmap f = android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length);
            if (f == null) { call.reject("foto"); return; }
            TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS).process(InputImage.fromBitmap(f, 0))
                .addOnSuccessListener(t -> call.resolve(new JSObject().put("texto", emLinhas(t))))
                .addOnFailureListener(e -> call.reject("leitor", e));
        } catch (Exception e) {
            call.reject("foto", e);
        }
    }

    /** o leitor separa em blocos; no cupom, "TOTAL" e o valor ficam longe um do outro mas na mesma altura */
    private static String emLinhas(Text t) {
        ArrayList<Text.Line> ls = new ArrayList<>();
        for (Text.TextBlock b : t.getTextBlocks()) for (Text.Line l : b.getLines()) if (l.getBoundingBox() != null) ls.add(l);
        ls.sort((a, b) -> Integer.compare(a.getBoundingBox().centerY(), b.getBoundingBox().centerY()));
        StringBuilder s = new StringBuilder();
        for (int i = 0; i < ls.size(); ) {
            ArrayList<Text.Line> fila = new ArrayList<>();
            android.graphics.Rect r = ls.get(i).getBoundingBox();
            while (i < ls.size() && ls.get(i).getBoundingBox().centerY() - r.centerY() < r.height() * 0.6) fila.add(ls.get(i++));
            fila.sort((a, b) -> Integer.compare(a.getBoundingBox().left, b.getBoundingBox().left));
            for (Text.Line l : fila) s.append(l.getText()).append(' ');
            s.append('\n');
        }
        return s.toString();
    }

    static void receber(Context c, Intent i) {
        if (i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        JSObject o = new JSObject();
        String atalho = i.getStringExtra("atalho");
        if (atalho != null && atalho.matches("[a-z]{1,20}")) o.put("atalho", atalho);
        else if (Intent.ACTION_SEND.equals(i.getAction())) {
            String t = i.getStringExtra(Intent.EXTRA_TEXT), titulo = i.getStringExtra(Intent.EXTRA_SUBJECT);
            if (t != null) o.put("texto", t.substring(0, Math.min(t.length(), 200_000)));
            if (titulo != null) o.put("titulo", titulo);
            Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
            // só arquivo entregue por outro app; nunca um caminho de dentro do Algibeira
            if (u != null && "content".equals(u.getScheme()) && !(c.getPackageName() + ".fileprovider").equals(u.getAuthority())) try {
                o.put("nome", nome(c, u)).put("tipo", c.getContentResolver().getType(u)).put("base64", Base64.encodeToString(ler(c, u), Base64.NO_WRAP));
            } catch (Exception e) {
                o.put("erro", "Não consegui abrir o arquivo");
            }
        }
        if (o.length() == 0) return;
        pedido = o;
        if (vivo != null) vivo.notifyListeners("pedido", new JSObject());
    }

    private static byte[] ler(Context c, Uri u) throws Exception {
        try (InputStream in = c.getContentResolver().openInputStream(u)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) {
                out.write(b, 0, n);
                if (out.size() > LIMITE) throw new Exception("arquivo grande demais");
            }
            return out.toByteArray();
        }
    }

    private static String nome(Context c, Uri u) {
        try (Cursor k = c.getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            return k != null && k.moveToFirst() ? k.getString(0) : "arquivo";
        } catch (Exception e) {
            return "arquivo";
        }
    }

    @PluginMethod
    public void pegarPedido(PluginCall call) {
        JSObject o = pedido;
        pedido = null;
        call.resolve(o == null ? new JSObject() : o);
    }

    // ---------------- tela ----------------
    @PluginMethod
    public void telaAcesa(PluginCall call) {
        marca(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON, call.getBoolean("ligado", false));
        call.resolve();
    }

    /** esconde o conteúdo na lista de apps recentes */
    @PluginMethod
    public void esconder(PluginCall call) {
        boolean liga = call.getBoolean("ligado", false);
        // no Android 13+ dá para esconder só dos recentes; antes disso, a trava também impede captura de tela
        if (Build.VERSION.SDK_INT >= 33) getActivity().runOnUiThread(() -> getActivity().setRecentsScreenshotEnabled(!liga));
        else marca(WindowManager.LayoutParams.FLAG_SECURE, liga);
        call.resolve();
    }

    private void marca(int f, boolean liga) {
        getActivity().runOnUiThread(() -> {
            if (liga) getActivity().getWindow().addFlags(f);
            else getActivity().getWindow().clearFlags(f);
        });
    }

    /** abre a tela do Android de imprimir ou salvar em PDF com o que está no app */
    @PluginMethod
    public void imprimir(PluginCall call) {
        String nome = call.getString("nome", "Algibeira");
        getActivity().runOnUiThread(() -> {
            PrintManager p = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
            p.print(nome, bridge.getWebView().createPrintDocumentAdapter(nome), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
            call.resolve();
        });
    }

    // ---------------- digital ----------------
    @PluginMethod
    public void temDigital(PluginCall call) {
        boolean pode = false;
        if (Build.VERSION.SDK_INT >= 30) pode = getContext().getSystemService(BiometricManager.class).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS;
        else if (Build.VERSION.SDK_INT == 29) pode = getContext().getSystemService(BiometricManager.class).canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS;
        call.resolve(new JSObject().put("pode", pode));
    }

    @PluginMethod
    public void digital(PluginCall call) {
        if (Build.VERSION.SDK_INT < 29) {
            call.reject("sem digital");
            return;
        }
        getActivity().runOnUiThread(() -> {
            BiometricPrompt.Builder b = new BiometricPrompt.Builder(getActivity()).setTitle("Abrir o Algibeira")
                .setNegativeButton("Usar o PIN", getActivity().getMainExecutor(), (d, w) -> call.resolve(new JSObject().put("ok", false)));
            if (Build.VERSION.SDK_INT >= 30) b.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG);
            b.build().authenticate(new CancellationSignal(), getActivity().getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) {
                    call.resolve(new JSObject().put("ok", true));
                }

                @Override
                public void onAuthenticationError(int codigo, CharSequence msg) {
                    call.resolve(new JSObject().put("ok", false));
                }
            });
        });
    }

    // ---------------- voz ----------------
    @PluginMethod
    public void ouvir(PluginCall call) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR").putExtra(RecognizerIntent.EXTRA_PROMPT, "Fale com o Gibi");
        try {
            startActivityForResult(call, i, "ouviu");
        } catch (ActivityNotFoundException e) {
            call.reject("sem reconhecimento de voz");
        }
    }

    @ActivityCallback
    private void ouviu(PluginCall call, ActivityResult r) {
        if (call == null) return;
        ArrayList<String> xs = r.getData() == null ? null : r.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        call.resolve(new JSObject().put("texto", r.getResultCode() == Activity.RESULT_OK && xs != null && !xs.isEmpty() ? xs.get(0) : ""));
    }

    @PluginMethod
    public void falar(PluginCall call) {
        String t = call.getString("texto", "");
        if (voz != null) {
            voz.speak(t, TextToSpeech.QUEUE_FLUSH, null, "gibi");
            call.resolve();
            return;
        }
        voz = new TextToSpeech(getContext(), ok -> {
            if (ok != TextToSpeech.SUCCESS) {
                voz = null;
                call.reject("sem voz");
                return;
            }
            voz.setLanguage(new Locale("pt", "BR"));
            voz.setPitch(1.25f);
            voz.speak(t, TextToSpeech.QUEUE_FLUSH, null, "gibi");
            call.resolve();
        });
    }

    @PluginMethod
    public void calar(PluginCall call) {
        if (voz != null) voz.stop();
        call.resolve();
    }

    // ---------------- pasta de backup ----------------
    @PluginMethod
    public void escolherPasta(PluginCall call) {
        try {
            startActivityForResult(call, new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION), "escolheu");
        } catch (ActivityNotFoundException e) {
            call.reject("sem seletor de pastas");
        }
    }

    @ActivityCallback
    private void escolheu(PluginCall call, ActivityResult r) {
        if (call == null) return;
        Uri u = r.getData() == null ? null : r.getData().getData();
        if (r.getResultCode() != Activity.RESULT_OK || u == null) {
            call.resolve(new JSObject());
            return;
        }
        getContext().getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        String id = DocumentsContract.getTreeDocumentId(u);
        call.resolve(new JSObject().put("uri", u.toString()).put("nome", id.substring(id.lastIndexOf(':') + 1)));
    }

    private Uri achar(Uri pasta, String nome) {
        Uri filhos = DocumentsContract.buildChildDocumentsUriUsingTree(pasta, DocumentsContract.getTreeDocumentId(pasta));
        try (Cursor c = getContext().getContentResolver().query(filhos, new String[] { DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME }, null, null, null)) {
            while (c != null && c.moveToNext()) if (nome.equals(c.getString(1))) return DocumentsContract.buildDocumentUriUsingTree(pasta, c.getString(0));
        }
        return null;
    }

    @PluginMethod
    public void gravarNaPasta(PluginCall call) {
        String nome = call.getString("nome", ""), texto = call.getString("texto", "");
        new Thread(() -> {
            try {
                Uri pasta = Uri.parse(call.getString("uri", "")), alvo = achar(pasta, nome);
                if (alvo == null) alvo = DocumentsContract.createDocument(getContext().getContentResolver(), DocumentsContract.buildDocumentUriUsingTree(pasta, DocumentsContract.getTreeDocumentId(pasta)), "application/octet-stream", nome);
                try (OutputStream o = getContext().getContentResolver().openOutputStream(alvo, "wt")) {
                    o.write(texto.getBytes(StandardCharsets.UTF_8));
                }
                call.resolve();
            } catch (Exception e) {
                call.reject("não consegui gravar na pasta: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void lerDaPasta(PluginCall call) {
        new Thread(() -> {
            try {
                Uri u = achar(Uri.parse(call.getString("uri", "")), call.getString("nome", ""));
                call.resolve(u == null ? new JSObject() : new JSObject().put("texto", new String(ler(getContext(), u), StandardCharsets.UTF_8)));
            } catch (Exception e) {
                call.reject("não consegui ler a pasta: " + e.getMessage());
            }
        }).start();
    }

    // ---------------- avisos do banco ----------------
    static void chegouAviso() {
        if (vivo != null) vivo.notifyListeners("aviso", new JSObject());
    }

    @PluginMethod
    public void avisos(PluginCall call) {
        call.resolve(new JSObject().put("ligado", AvisoBanco.ligado(getContext())).put("itens", AvisoBanco.lista(getContext())));
    }

    @PluginMethod
    public void tirarAvisos(PluginCall call) {
        try {
            AvisoBanco.tirar(getContext(), call.getArray("ids"));
            call.resolve();
        } catch (Exception e) {
            call.reject("avisos", e);
        }
    }

    /** a tela do Android que libera o acesso às notificações, ou a do app, onde se permite a configuração restrita */
    @PluginMethod
    public void liberarAvisos(PluginCall call) {
        ArrayList<Intent> xs = new ArrayList<>();
        if (call.getBoolean("app", false)) xs.add(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null)));
        else {
            if (Build.VERSION.SDK_INT >= 30) xs.add(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, new ComponentName(getContext(), AvisoBanco.class).flattenToString()));
            xs.add(new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS"));
        }
        for (Intent i : xs) try {
            getActivity().startActivity(i);
            call.resolve();
            return;
        } catch (Exception e) {
            // este celular não tem essa tela: tenta a próxima
        }
        call.reject("sem a tela de notificações");
    }

    // ---------------- widget ----------------
    @PluginMethod
    public void widget(PluginCall call) {
        WidgetSaldo.guardar(getContext(), call.getString("titulo", ""), call.getString("valor", ""), call.getString("linha", ""));
        call.resolve();
    }
}
