package com.algibeira.app;

import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import android.service.quicksettings.TileService;
import androidx.annotation.RequiresApi;

/** Botão "Anotar gasto" nas Configurações rápidas. */
@RequiresApi(24)
public class BlocoGasto extends TileService {
    @Override
    @SuppressWarnings("deprecation")
    public void onClick() {
        Intent i = WidgetSaldo.abrir(this, "gasto");
        if (Build.VERSION.SDK_INT >= 34) startActivityAndCollapse(PendingIntent.getActivity(this, 9, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        else startActivityAndCollapse(i);
    }
}
