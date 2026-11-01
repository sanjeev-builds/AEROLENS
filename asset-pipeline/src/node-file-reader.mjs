/** Minimal asynchronous Blob reader for Three r180's texture-free GLB writer.
 * No DOM/canvas emulation; texture export is deliberately unsupported.
 * Explicitly installed by Node entry points, never by the geometry builder.
 */
export function installNodeFileReader() {
  if(typeof globalThis.FileReader!=='undefined')return;
  globalThis.FileReader=class {
    result=null;
    error=null;
    readAsArrayBuffer(blob) { this.read(blob,false); }
    readAsDataURL(blob) { this.read(blob,true); }
    read(blob,dataUrl) {
      blob.arrayBuffer().then(buffer=>{
        this.result=dataUrl?`data:${blob.type||'application/octet-stream'};base64,${Buffer.from(buffer).toString('base64')}`:buffer;
        this.onload?.({target:this});this.onloadend?.({target:this});
      },error=>{this.error=error;this.onerror?.({target:this});this.onloadend?.({target:this});});
    }
  };
}
