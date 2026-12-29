package com.draborneagle.craftpixel;

import android.net.Uri;
import android.content.*;
import android.database.MatrixCursor;
import android.database.Cursor;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

public final class UpdateFile extends ContentProvider {
    static final Uri URI=Uri.parse("content://com.draborneagle.craftpixel.update/install.apk");
    static final String TYPE="application/vnd.android.package-archive";
    private File file(){return new File(getContext().getCacheDir(),"install.apk");}
    public boolean onCreate(){return true;}
    public String getType(Uri uri){return URI.equals(uri)?TYPE:null;}
    public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException{
        if(!URI.equals(uri)||!"r".equals(mode))throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(),ParcelFileDescriptor.MODE_READ_ONLY);
    }
    public Cursor query(Uri uri,String[] cols,String where,String[] args,String order){
        if(!URI.equals(uri))return null;
        MatrixCursor c=new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE});
        c.addRow(new Object[]{"install.apk",file().length()});
        return c;
    }
    public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
    public int update(Uri u,ContentValues v,String w,String[] args){throw new UnsupportedOperationException();}
    public int delete(Uri u,String w,String[] args){throw new UnsupportedOperationException();}
}
