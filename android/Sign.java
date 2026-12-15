import java.io.*;
import java.security.*;
import java.security.cert.X509Certificate;
import java.util.*;
import com.android.apksig.*;
public class Sign{
 public static void main(String[] args) throws Exception{
    KeyStore ks=KeyStore.getInstance("PKCS12");
    char[] pwd="localprototype".toCharArray();
    try(InputStream stream=new FileInputStream("preview.p12")){ks.load(stream,pwd);}
    ApkSigner.SignerConfig config=new ApkSigner.SignerConfig.Builder("preview",(PrivateKey)ks.getKey("preview",pwd),List.of((X509Certificate)ks.getCertificate("preview"))).build();
    File file=new File("../outputs/PoseKaro.apk");
    new ApkSigner.Builder(List.of(config)).setInputApk(new File("app-unsigned.apk")).setOutputApk(file).setV4SigningEnabled(false).setV1SigningEnabled(false).setV2SigningEnabled(true).setV3SigningEnabled(true).build().sign();
    ApkVerifier.Result result=new ApkVerifier.Builder(file).build().verify();
    System.out.println("APK verified: "+result.isVerified()+", v2: "+result.isVerifiedUsingV2Scheme()+", v3: "+result.isVerifiedUsingV3Scheme());
    if(!result.isVerified())throw new Exception(result.getErrors().toString());
 }
}
