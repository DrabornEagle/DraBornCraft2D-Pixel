package com.draborneagle.craftpixel;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.*;
import java.io.*;
import java.net.*;
import java.util.Arrays;
import java.util.Collections;
import org.json.*;

public final class Launcher extends Activity {
    static final String ORIGIN = "https://appassets.androidplatform.net/";
    static final String RELEASES = "https://api.github.com/repos/DrabornEagle/DraBornCraft2D-Pixel/releases/latest";
    static final String PREFIX = "https://github.com/DrabornEagle/DraBornCraft2D-Pixel/releases/download/";
    static final String FHD = "https://www.draborneagle.com/DraBornCraft2D-Pixel/art/full-hd.png";
    WebView browser;
    boolean pending;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        browser = new WebView(this);
        setContentView(browser);
        WebSettings s = browser.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(false);
        browser.setBackgroundColor(0xff061624);
        browser.setWebChromeClient(new WebChromeClient());
        browser.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request){
                String url = request.getUrl().toString();
                if(url.startsWith(ORIGIN)) return false;
                if(url.startsWith("https://github.com/DrabornEagle/DraBornCraft2D-Pixel/")){
                    try {startActivity(new Intent(Intent.ACTION_VIEW,request.getUrl()));} catch(Exception ignored){}
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
                Uri uri = req.getUrl();
                String url = uri.toString();
                if(!url.startsWith(ORIGIN)) return null;
                String path = uri.getPath().substring(1);
                if(path.isEmpty()) path="index.html";
                try {
                    if(path.equals("art/full-hd.png")){
                        File dst=new File(getFilesDir(),"full-hd-1.png");
                        if(!dst.exists()) download(FHD,dst,4000000);
                        return new WebResourceResponse("image/png",null,new FileInputStream(dst));
                    }
                    if(path.contains("..")||!path.matches("[a-zA-Z0-9_./-]+")) throw new IOException();
                    String mime=path.endsWith(".js")?"text/javascript":path.endsWith(".css")?"text/css":
                        path.endsWith(".png")?"image/png":path.endsWith(".woff2")?"font/woff2":
                        path.endsWith(".mp3")?"audio/mpeg":path.endsWith(".webmanifest")?"application/manifest+json":"text/html";
                    InputStream stream=getAssets().open("client/"+path);
                    return new WebResourceResponse(mime,mime.startsWith("text/")?"UTF-8":null,stream);
                } catch(Exception ex){
                    return new WebResourceResponse("text/plain","utf-8",404,"Unavailable",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
                }
            }
        });
        browser.loadUrl(ORIGIN+"index.html");
        new Thread(this::update,"release-check").start();
    }
    static HttpURLConnection connect(String url)throws IOException {
        HttpURLConnection conn=(HttpURLConnection)new URL(url).openConnection();
        conn.setConnectTimeout(10000);conn.setReadTimeout(25000);
        conn.setRequestProperty("User-Agent","DraBornCraft-Android");
        if(conn.getResponseCode()!=200){conn.disconnect();throw new IOException();}
        return conn;
    }
    static synchronized void download(String url,File dst,int limit)throws IOException {
        File tmp=new File(dst.getAbsolutePath()+".part");
        HttpURLConnection c=connect(url);
        try(InputStream in=c.getInputStream(); FileOutputStream out=new FileOutputStream(tmp)){
            byte[] buf=new byte[32768];int total=0,n;
            while((n=in.read(buf))!=-1){
                total+=n;
                if(total>limit)throw new IOException();
                out.write(buf,0,n);
            }
            if(total<1024||c.getContentLength()>0&&c.getContentLength()!=total)throw new IOException();
        } finally {c.disconnect();}
        if(!tmp.renameTo(dst))throw new IOException();
    }
    private boolean trusted(File file,PackageInfo current){
        PackageInfo apk=getPackageManager().getPackageArchiveInfo(file.getAbsolutePath(),PackageManager.GET_SIGNATURES);
        return apk!=null&&getPackageName().equals(apk.packageName)&&apk.versionCode>current.versionCode
            &&apk.signatures!=null&&apk.signatures.length>0&&Arrays.equals(apk.signatures,current.signatures);
    }
    private void update(){
        try{
            HttpURLConnection c=connect(RELEASES);
            StringBuilder json=new StringBuilder();
            try(BufferedReader r=new BufferedReader(new InputStreamReader(c.getInputStream(),"UTF-8"))){
                String line;
                while((line=r.readLine())!=null&&json.length()<250000)json.append(line);
            }finally{c.disconnect();}
            JSONObject release=new JSONObject(json.toString());
            PackageInfo now=getPackageManager().getPackageInfo(getPackageName(),PackageManager.GET_SIGNATURES);
            String tag=release.getString("tag_name");
            if(tag.equals("v"+now.versionName)||!tag.matches("v[0-9]+(\\.[0-9]+){1,3}"))return;
            JSONArray assets=release.getJSONArray("assets");
            for(int i=0;i<assets.length();i++){
                JSONObject a=assets.getJSONObject(i);
                String link=a.getString("browser_download_url");
                if(!link.equals(PREFIX+tag+"/DraBornCraft2D-Pixel.apk"))continue;
                File apk=new File(getCacheDir(),"install.apk");
                if(!apk.isFile()||!trusted(apk,now)||!tag.equals(getPreferences(0).getString("ready",""))){
                    download(link,apk,150000000);
                }
                if(!trusted(apk,now)){apk.delete();return;}
                getPreferences(0).edit().putString("ready",tag).apply();
                runOnUiThread(()->{
                    if(!isFinishing()&&!isDestroyed()) new AlertDialog.Builder(this)
                      .setTitle("DraBornCraft "+tag).setMessage("Güncelleme indirildi ve imza doğrulandı.")
                      .setPositiveButton("Yükle",(d,k)->install()).setNegativeButton("Daha sonra",null).show();
                });
                break;
            }
        }catch(Exception ignored){/* The bundled version remains available offline. */}
    }
    void install(){
        try{
            if(!getPackageManager().canRequestPackageInstalls()){
                pending=true;
                startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+getPackageName())));
                return;
            }
            Intent intent=new Intent(Intent.ACTION_VIEW).setDataAndType(UpdateFile.URI,UpdateFile.TYPE);
            startActivity(intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        }catch(Exception e){android.widget.Toast.makeText(this,"Yükleyici açılamadı. GitHub sürümlerini kontrol et.",1).show();}
    }
    @Override public void onWindowFocusChanged(boolean hasFocus){
        super.onWindowFocusChanged(hasFocus);
        if(hasFocus)getWindow().getDecorView().setSystemUiVisibility(5894);
    }
    @Override protected void onResume(){
        super.onResume();browser.onResume();
        if(pending){pending=false;if(getPackageManager().canRequestPackageInstalls())install();}
    }
    @Override protected void onPause(){browser.onPause();super.onPause();}
    @Override public void onBackPressed(){browser.evaluateJavascript("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))",null);}
    @Override public void onDestroy(){browser.destroy();super.onDestroy();}
}
