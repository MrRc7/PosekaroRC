package app.posekaro.guide;

import android.Manifest;
import android.app.Activity;
import android.os.Bundle;
import android.content.ContentValues;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.*;
import java.io.*;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;
    private PermissionRequest pending;
    private ValueCallback<Uri[]> filePicker;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(0xfffbfaf6);
        getWindow().setNavigationBarColor(0xfffbfaf6);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        web = new WebView(this);
        setContentView(web);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest req){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest req){
                Uri uri=req.getUrl();
                String path=uri.getPath();
                if ("https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && path!=null && path.matches("/[a-zA-Z0-9_-]+[.][a-z0-9]+")){
                    String mime=path.endsWith(".html")?"text/html":path.endsWith(".js")?"application/javascript":path.endsWith(".css")?"text/css":path.endsWith(".png")?"image/png":path.endsWith(".woff2")?"font/woff2":path.endsWith(".wasm")?"application/wasm":path.endsWith(".task")?"application/octet-stream":"application/json";
                    try{return new WebResourceResponse(mime, mime.startsWith("image")||mime.startsWith("font")||path.endsWith(".wasm")||path.endsWith(".task")?null:"utf-8", getAssets().open(path.substring(1)));}catch(IOException e){}
                }
                return new WebResourceResponse("text/plain","utf-8",null);
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb, WebChromeClient.FileChooserParams params){
                if(filePicker!=null)filePicker.onReceiveValue(null);
                filePicker=cb;
                android.content.Intent pick=new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);
                pick.addCategory(android.content.Intent.CATEGORY_OPENABLE);
                pick.setType("image/*");
                try{startActivityForResult(pick,57);}catch(Exception e){cb.onReceiveValue(null);filePicker=null;}
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest request){
                if (!HOST.equals(request.getOrigin().getHost()) || !"https".equals(request.getOrigin().getScheme()) || pending!=null || !java.util.Arrays.asList(request.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){
                    request.deny();return;
                }
                if (checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED){
                    request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                } else {
                    pending=request;
                    requestPermissions(new String[]{Manifest.permission.CAMERA},31);
                }
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest req){if(pending==req)pending=null;}
        });
        web.addJavascriptInterface(new PhotoWriter(),"PoseKaroAndroid");
        web.loadUrl("https://"+HOST+"/index.html");
    }
    @Override protected void onActivityResult(int code,int result,android.content.Intent data){
        super.onActivityResult(code,result,data);
        if(code==57 && filePicker!=null){
            Uri uri=(result==RESULT_OK && data!=null)?data.getData():null;
            filePicker.onReceiveValue(uri!=null && "content".equals(uri.getScheme())?new Uri[]{uri}:null);
            filePicker=null;
        }
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] grants){
        super.onRequestPermissionsResult(code,permissions,grants);
        if(code==31 && pending!=null){
            if(grants.length>0 && grants[0]==PackageManager.PERMISSION_GRANTED)
                pending.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            else pending.deny();
            pending=null;
        }
    }
    public final class PhotoWriter {
        @JavascriptInterface public boolean save(String image){
            if(image==null || !image.startsWith("data:image/jpeg;base64,") || image.length()>18000000)return false;
            Uri out=null;
            try{
                byte[] bytes=Base64.decode(image.substring(image.indexOf(',')+1),Base64.DEFAULT);
                if(bytes.length<4 || bytes[0]!=(byte)255 || bytes[1]!=(byte)216)return false;
                ContentValues v=new ContentValues();
                v.put(MediaStore.Images.Media.DISPLAY_NAME,"PoseKaro-"+System.currentTimeMillis()+".jpg");
                v.put(MediaStore.Images.Media.MIME_TYPE,"image/jpeg");
                v.put(MediaStore.Images.Media.RELATIVE_PATH,"Pictures/PoseKaro");
                v.put(MediaStore.Images.Media.IS_PENDING,1);
                out=getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,v);
                if(out==null)return false;
                try(OutputStream o=getContentResolver().openOutputStream(out)){o.write(bytes);}
                v.clear();
                v.put(MediaStore.Images.Media.IS_PENDING,0);
                if(getContentResolver().update(out,v,null,null)==0)throw new IOException();
                return true;
            }catch(Exception e){
                if(out!=null)try{getContentResolver().delete(out,null,null);}catch(Exception ignored){}
                return false;
            }
        }
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("typeof back==='function' && back()",value->{if(!"true".equals(value))finish();});
    }
    @Override protected void onPause(){web.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();web.onResume();}
    @Override protected void onDestroy(){web.destroy();super.onDestroy();}
}
