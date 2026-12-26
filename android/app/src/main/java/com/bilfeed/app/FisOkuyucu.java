package com.bilfeed.app;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Point;
import android.os.Environment;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.io.File;

/** Fotoğraftaki yazıları telefonun içinde okur ve yerleriyle birlikte sayfaya verir. */
@CapacitorPlugin(name = "FisOkuyucu")
public class FisOkuyucu extends Plugin {

    private TextRecognizer okuyucu;

    @PluginMethod
    public void oku(PluginCall call) {
        String resim = call.getString("resim");
        Bitmap bitmap = null;
        if (resim != null) {
            try {
                byte[] veri = Base64.decode(resim, Base64.DEFAULT);
                bitmap = BitmapFactory.decodeByteArray(veri, 0, veri.length);
            } catch (IllegalArgumentException | OutOfMemoryError e) {
                // Aşağıda resim yokmuş gibi ele alınır.
            }
        }
        if (bitmap == null) {
            call.reject("Resim açılamadı");
            cekilenleriSil();
            return;
        }
        // Buradan kaçan bir hata uygulamayı kapatır; hepsi sayfaya "okunamadı" diye döner.
        try {
            if (okuyucu == null) okuyucu = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
            okuyucu
                .process(InputImage.fromBitmap(bitmap, 0))
                .addOnSuccessListener((yazi) -> cevapla(call, yazi))
                .addOnFailureListener((e) -> call.reject("Yazı okunamadı", e))
                .addOnCompleteListener((t) -> cekilenleriSil());
        } catch (RuntimeException e) {
            call.reject("Yazı okunamadı", e);
            cekilenleriSil();
        }
    }

    private static void cevapla(PluginCall call, Text yazi) {
        JSObject cevap;
        try {
            cevap = cevir(yazi);
        } catch (RuntimeException e) {
            call.reject("Yazı okunamadı", e);
            return;
        }
        call.resolve(cevap);
    }

    private static JSObject cevir(Text yazi) {
        JSArray parcalar = new JSArray();
        for (Text.TextBlock blok : yazi.getTextBlocks()) {
            for (Text.Line satir : blok.getLines()) {
                Point[] noktalar = satir.getCornerPoints();
                if (noktalar == null || noktalar.length != 4) continue;
                JSArray koseler = new JSArray();
                for (Point n : noktalar) koseler.put(new JSObject().put("x", n.x).put("y", n.y));
                parcalar.put(new JSObject().put("metin", satir.getText()).put("koseler", koseler));
            }
        }
        return new JSObject().put("parcalar", parcalar);
    }

    /** Capacitor, kameradan gelen fotoğrafları uygulamanın kendi klasöründe bırakır; birikmesinler. */
    private void cekilenleriSil() {
        File klasor = getContext().getExternalFilesDir(Environment.DIRECTORY_PICTURES);
        File[] dosyalar = klasor == null ? null : klasor.listFiles((d, ad) -> ad.startsWith("JPEG_") && ad.endsWith(".jpg"));
        if (dosyalar == null) return;
        for (File dosya : dosyalar) dosya.delete();
    }

    @Override
    protected void handleOnDestroy() {
        if (okuyucu != null) okuyucu.close();
    }
}
