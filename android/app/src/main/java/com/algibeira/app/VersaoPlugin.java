package com.algibeira.app;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.plugin.WebView;
import java.io.File;

/**
 * Abre o app a partir de uma versão baixada (a busca e a conferência ficam em src/lib/atualizar.ts).
 * Se ela não abrir em 3 tentativas, volta para a versão que veio no APK. Um APK novo também zera isto (Bridge.isNewBinary).
 */
@CapacitorPlugin(name = "Versao")
public class VersaoPlugin extends Plugin {
    private static final String TENTATIVAS = "algibeiraTentativas", RUIM = "algibeiraRuim";

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(WebView.WEBVIEW_PREFS_NAME, Context.MODE_PRIVATE);
    }

    static void conferir(Context c) {
        SharedPreferences p = prefs(c);
        String pasta = p.getString(WebView.CAP_SERVER_PATH, null);
        if (pasta == null || pasta.isEmpty()) return;
        int n = p.getInt(TENTATIVAS, 0) + 1;
        if (n > 3) p.edit().putString(WebView.CAP_SERVER_PATH, "").putString(RUIM, new File(pasta).getName()).putInt(TENTATIVAS, 0).commit();
        else p.edit().putInt(TENTATIVAS, n).commit();
    }

    @PluginMethod
    public void usar(PluginCall call) {
        String v = call.getString("v", "");
        File pasta = new File(getContext().getFilesDir(), "versoes/" + v);
        if (!v.matches("\\d+") || !new File(pasta, "index.html").isFile()) {
            call.reject("versão não encontrada");
            return;
        }
        prefs(getContext()).edit().putString(WebView.CAP_SERVER_PATH, pasta.getPath()).putInt(TENTATIVAS, 0).commit();
        bridge.setServerBasePath(pasta.getPath());
        call.resolve();
    }

    @PluginMethod
    public void pronto(PluginCall call) {
        prefs(getContext()).edit().putInt(TENTATIVAS, 0).apply();
        call.resolve(new JSObject().put("ruim", prefs(getContext()).getString(RUIM, null)));
    }
}
