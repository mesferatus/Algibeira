package com.algibeira.app;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle saved) {
        VersaoPlugin.conferir(this); // antes de o Capacitor escolher de onde abrir
        registerPlugin(VersaoPlugin.class);
        registerPlugin(AparelhoPlugin.class);
        // girar a tela ou voltar da lista de recentes repete o mesmo pedido: só vale na primeira vez
        if (saved == null) AparelhoPlugin.receber(this, getIntent());
        super.onCreate(saved);
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        AparelhoPlugin.receber(this, i);
    }
}
