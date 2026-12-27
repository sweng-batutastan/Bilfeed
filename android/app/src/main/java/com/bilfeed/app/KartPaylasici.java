package com.bilfeed.app;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/** Özet kartını telefonun paylaşma menüsüne verir. */
@CapacitorPlugin(name = "KartPaylasici")
public class KartPaylasici extends Plugin {

    private static final long BIR_GUN = 24 * 60 * 60 * 1000L;

    @PluginMethod
    public void paylas(PluginCall call) {
        String resim = call.getString("resim");
        if (resim == null) {
            call.reject("Resim yok");
            return;
        }
        try {
            Uri adres = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                kaydet(Base64.decode(resim, Base64.DEFAULT))
            );
            Intent gonder = new Intent(Intent.ACTION_SEND)
                .setType("image/png")
                .putExtra(Intent.EXTRA_STREAM, adres)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            // Menüdeki küçük önizleme resmi buradan okur.
            gonder.setClipData(ClipData.newRawUri(null, adres));
            getActivity().startActivity(Intent.createChooser(gonder, null));
            call.resolve();
        } catch (IOException | RuntimeException e) {
            call.reject("Kart paylaşılamadı", e);
        }
    }

    /** Her kart ayrı addadır: diğer uygulamalar aynı adresteki eski resmi hatırlayabilir. */
    private File kaydet(byte[] veri) throws IOException {
        File klasor = new File(getContext().getCacheDir(), "paylasim");
        if (!klasor.isDirectory() && !klasor.mkdirs()) throw new IOException("Klasör açılamadı");
        long simdi = System.currentTimeMillis();
        File[] eskiler = klasor.listFiles((dosya) -> simdi - dosya.lastModified() > BIR_GUN);
        if (eskiler != null) for (File dosya : eskiler) dosya.delete();
        File kart = new File(klasor, "bilfeed-hesap-" + simdi + ".png");
        try (FileOutputStream cikis = new FileOutputStream(kart)) {
            cikis.write(veri);
        }
        return kart;
    }
}
