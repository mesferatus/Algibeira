package com.algibeira.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

/** Widget da tela inicial: mostra o que o app mandou da última vez e tem botões para anotar. */
public class WidgetSaldo extends AppWidgetProvider {
    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("widget", Context.MODE_PRIVATE);
    }

    static void guardar(Context c, String titulo, String valor, String linha) {
        prefs(c).edit().putString("titulo", titulo).putString("valor", valor).putString("linha", linha).apply();
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        desenhar(c, m, m.getAppWidgetIds(new ComponentName(c, WidgetSaldo.class)));
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        desenhar(c, m, ids);
    }

    static Intent abrir(Context c, String atalho) {
        Intent i = new Intent(c, MainActivity.class).setAction("algibeira." + atalho).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return atalho.isEmpty() ? i : i.putExtra("atalho", atalho);
    }

    private static PendingIntent toque(Context c, int n, String atalho) {
        return PendingIntent.getActivity(c, n, abrir(c, atalho), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void desenhar(Context c, AppWidgetManager m, int[] ids) {
        SharedPreferences p = prefs(c);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_saldo);
            v.setTextViewText(R.id.w_titulo, p.getString("titulo", "Algibeira"));
            v.setTextViewText(R.id.w_valor, p.getString("valor", "Abra o app"));
            v.setTextViewText(R.id.w_linha, p.getString("linha", ""));
            v.setOnClickPendingIntent(R.id.w_tudo, toque(c, 1, ""));
            v.setOnClickPendingIntent(R.id.w_gasto, toque(c, 2, "gasto"));
            v.setOnClickPendingIntent(R.id.w_item, toque(c, 3, "item"));
            m.updateAppWidget(id, v);
        }
    }
}
