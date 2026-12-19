/* Codifica/decodifica objetos em texto curto para links (compartilhar ficha / snapshot do portrait).
 * Usa deflate-raw (CompressionStream) quando o navegador tem; senão, só base64url. */
(function (g) {
  'use strict';
  const b64 = {
    enc(bytes) {
      let s = ''; const CH = 0x8000;
      for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
      return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },
    dec(str) {
      str = str.replace(/-/g, '+').replace(/_/g, '/');
      while (str.length % 4) str += '=';
      const bin = atob(str), out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    },
  };
  async function pipe(bytes, stream) {
    const w = stream.writable.getWriter(); w.write(bytes); w.close();
    return new Uint8Array(await new Response(stream.readable).arrayBuffer());
  }
  async function encode(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream === 'function') {
      try { return 'c.' + b64.enc(await pipe(bytes, new CompressionStream('deflate-raw'))); } catch (e) { /* cai no modo simples */ }
    }
    return 'p.' + b64.enc(bytes);
  }
  async function decode(str) {
    if (typeof str !== 'string' || str.length > 6e6) throw new Error('tamanho');
    const i = str.indexOf('.'), type = str.slice(0, i), data = b64.dec(str.slice(i + 1));
    let bytes = data;
    if (type === 'c') {
      if (typeof DecompressionStream !== 'function') throw new Error('sem-suporte');
      bytes = await pipe(data, new DecompressionStream('deflate-raw'));
    } else if (type !== 'p') throw new Error('formato');
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  g.OBL_SHARE = { encode, decode };
})(window);
