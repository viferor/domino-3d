package com.viferor.domino;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import org.json.JSONObject;
import java.io.*;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;
public class MainActivity extends Activity{
private WebView w;
private String pending,pendingMime="application/json",pendingCb="onBackupExported";
public class Bridge{
@JavascriptInterface public void saveFile(String txt,String name,String mime){pending=txt;pendingMime=mime;pendingCb="onFileSaved";runOnUiThread(()->{Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType(pendingMime);i.putExtra(Intent.EXTRA_TITLE,name);startActivityForResult(i,1);});}
@JavascriptInterface public void shareText(String txt){runOnUiThread(()->{Intent i=new Intent(Intent.ACTION_SEND);i.setType("text/plain");i.putExtra(Intent.EXTRA_SUBJECT,"Partida de dominó");i.putExtra(Intent.EXTRA_TEXT,txt);startActivity(Intent.createChooser(i,"Compartir partida"));});}
@JavascriptInterface public void exportBackup(String json,String name){pending=json;pendingMime="application/json";pendingCb="onBackupExported";runOnUiThread(()->{Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("application/json");i.putExtra(Intent.EXTRA_TITLE,name);startActivityForResult(i,1);});}
@JavascriptInterface public String getKey(){File f=keyFile();if(!f.exists())return"";try(InputStream in=new FileInputStream(f)){ByteArrayOutputStream b=new ByteArrayOutputStream();byte[] buf=new byte[1024];int n;while((n=in.read(buf))>0)b.write(buf,0,n);return b.toString("UTF-8");}catch(IOException e){return"";}}
@JavascriptInterface public void setKey(String k){File f=keyFile();if(k==null||k.isEmpty()){f.delete();return;}try(OutputStream o=new FileOutputStream(f)){o.write(k.getBytes("UTF-8"));}catch(IOException e){js("window.onBackupError&&onBackupError("+JSONObject.quote(e.toString())+")");}}
@JavascriptInterface public void paste(){runOnUiThread(()->{ClipboardManager c=(ClipboardManager)getSystemService(CLIPBOARD_SERVICE);ClipData d=c.getPrimaryClip();if(d!=null&&d.getItemCount()>0)js("window.onPasteText&&onPasteText("+JSONObject.quote(String.valueOf(d.getItemAt(0).coerceToText(MainActivity.this)))+")");});}
@JavascriptInterface public void importBackup(){runOnUiThread(()->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("*/*");startActivityForResult(i,2);});}
}
private File keyFile(){return new File(getNoBackupFilesDir(),"tutor.key");}
private void js(String s){runOnUiThread(()->w.evaluateJavascript(s,null));}
@Override protected void onActivityResult(int req,int res,Intent data){super.onActivityResult(req,res,data);
if(res!=RESULT_OK||data==null||data.getData()==null){if(req==1)js("window."+pendingCb+"&&"+pendingCb+"(false)");return;}
Uri u=data.getData();
try{if(req==1){OutputStream o=getContentResolver().openOutputStream(u);o.write(pending.getBytes("UTF-8"));o.close();js("window."+pendingCb+"&&"+pendingCb+"(true)");}
else{InputStream in=getContentResolver().openInputStream(u);ByteArrayOutputStream b=new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;while((n=in.read(buf))>0)b.write(buf,0,n);in.close();js("window.onBackupImported&&onBackupImported("+JSONObject.quote(b.toString("UTF-8"))+")");}}
catch(Exception e){js("window.onBackupError&&onBackupError("+JSONObject.quote(e.toString())+")");}}
@Override protected void onCreate(Bundle b){super.onCreate(b);w=new WebView(this);WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(true);s.setMediaPlaybackRequiresUserGesture(false);w.setOnLongClickListener(v->true);w.setLongClickable(false);w.setHapticFeedbackEnabled(false);w.setOverScrollMode(View.OVER_SCROLL_NEVER);w.addJavascriptInterface(new Bridge(),"AndroidBridge");setContentView(w);hide();w.loadUrl("file:///android_asset/www/index.html");}
@Override public void onWindowFocusChanged(boolean f){super.onWindowFocusChanged(f);if(f)hide();}
private void hide(){w.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);}
}
