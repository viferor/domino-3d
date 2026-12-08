package com.viferor.domino;
import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;
public class MainActivity extends Activity{
private WebView w;
@Override protected void onCreate(Bundle b){super.onCreate(b);w=new WebView(this);WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(true);s.setMediaPlaybackRequiresUserGesture(false);w.setOnLongClickListener(v->true);w.setLongClickable(false);w.setHapticFeedbackEnabled(false);w.setOverScrollMode(View.OVER_SCROLL_NEVER);setContentView(w);hide();w.loadUrl("file:///android_asset/www/index.html");}
@Override public void onWindowFocusChanged(boolean f){super.onWindowFocusChanged(f);if(f)hide();}
private void hide(){w.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);}
}
