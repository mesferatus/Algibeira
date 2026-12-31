package com.algibeira.app;

import android.app.Notification;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.os.Bundle;
import android.provider.Settings;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Guarda os avisos do Itaú que falam de dinheiro, para o app anotar o gasto na hora.
 * Aviso de qualquer outro app é descartado aqui, sem ser lido. Nada sai do aparelho: a fila é apagada assim que o app anota.
 */
public class AvisoBanco extends NotificationListenerService {
    private static final int CABE = 200;

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("avisos", Context.MODE_PRIVATE);
    }

    static boolean ligado(Context c) {
        String s = Settings.Secure.getString(c.getContentResolver(), "enabled_notification_listeners");
        if (s != null) for (String x : s.split(":")) if (new ComponentName(c, AvisoBanco.class).equals(ComponentName.unflattenFromString(x))) return true;
        return false;
    }

    private boolean doBanco(String pacote) {
        if (pacote.equals("com.itau") || pacote.startsWith("com.itau.") || pacote.startsWith("com.itaucard.")) return true;
        // só no APK de teste: o emulador não tem o app do banco, e o aviso de mentira vem do shell
        return pacote.equals("com.android.shell") && (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
    }

    /** ao ligar (ou religar o celular), aproveita os avisos que ainda estão na tela */
    @Override
    public void onListenerConnected() {
        try {
            for (StatusBarNotification s : getActiveNotifications()) onNotificationPosted(s);
        } catch (Exception e) {
            // o Android ainda não entregou a lista: os próximos avisos chegam normalmente
        }
    }

    @Override
    public void onNotificationPosted(StatusBarNotification s) {
        if (s == null || !doBanco(s.getPackageName())) return;
        Notification n = s.getNotification();
        if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        Bundle x = n.extras;
        CharSequence titulo = x.getCharSequence(Notification.EXTRA_TITLE), grande = x.getCharSequence(Notification.EXTRA_BIG_TEXT), curto = x.getCharSequence(Notification.EXTRA_TEXT);
        String t = titulo == null ? "" : titulo.toString(), c = grande != null && grande.length() > 0 ? grande.toString() : curto == null ? "" : curto.toString();
        if (!(t + c).contains("R$")) return;
        long em = n.when > 0 ? n.when : s.getPostTime();
        String id = Integer.toHexString((s.getKey() + "|" + em).hashCode()) + Long.toString(em, 36);
        if (guardar(this, id, s.getPackageName(), t, c, em)) AparelhoPlugin.chegouAviso();
    }

    private static synchronized boolean guardar(Context c, String id, String pacote, String titulo, String texto, long em) {
        try {
            JSONArray xs = lista(c), feitos = new JSONArray(prefs(c).getString("feitos", "[]"));
            for (int i = 0; i < feitos.length(); i++) if (id.equals(feitos.getString(i))) return false;
            for (int i = 0; i < xs.length(); i++) if (id.equals(xs.getJSONObject(i).getString("id"))) return false;
            xs.put(new JSONObject().put("id", id).put("app", pacote).put("titulo", corta(titulo)).put("texto", corta(texto)).put("em", em));
            while (xs.length() > CABE) xs.remove(0);
            return prefs(c).edit().putString("fila", xs.toString()).commit();
        } catch (Exception e) {
            return false;
        }
    }

    private static String corta(String s) {
        return s.substring(0, Math.min(s.length(), 500));
    }

    static synchronized JSONArray lista(Context c) {
        try {
            return new JSONArray(prefs(c).getString("fila", "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    /** apaga o que o app já anotou; fica só o código, para o mesmo aviso não entrar de novo */
    static synchronized void tirar(Context c, JSONArray ids) throws Exception {
        String quais = ids.toString();
        JSONArray fica = new JSONArray(), xs = lista(c), feitos = new JSONArray(prefs(c).getString("feitos", "[]"));
        for (int i = 0; i < xs.length(); i++) {
            JSONObject x = xs.getJSONObject(i);
            if (quais.contains("\"" + x.getString("id") + "\"")) feitos.put(x.getString("id"));
            else fica.put(x);
        }
        while (feitos.length() > CABE) feitos.remove(0);
        prefs(c).edit().putString("fila", fica.toString()).putString("feitos", feitos.toString()).commit();
    }
}
