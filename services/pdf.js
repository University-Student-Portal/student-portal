// Minimal multi-page PDF writer (ASCII text only)
module.exports = lines => {
  const pages = [];
  for (let i = 0; i < Math.max(lines.length, 1); i += 45) pages.push(lines.slice(i, i + 45));
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', '', '<</Type/Font/Subtype/Type1/BaseFont/Courier>>'];
  const kids = pages.map(p => {
    const text = p.map(l => `(${l.replace(/[^\x20-\x7e]/g, '?').replace(/[\\()]/g, '\\$&')}) '`).join('\n');
    const s = `BT /F1 11 Tf 16 TL 50 800 Td\n${text}\nET`;
    const n = objs.push(`<</Length ${s.length}>>\nstream\n${s}\nendstream`);
    return objs.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R>>>>/Contents ${n} 0 R>>`) + ' 0 R';
  });
  objs[1] = `<</Type/Pages/Kids[${kids.join(' ')}]/Count ${kids.length}>>`;
  let out = '%PDF-1.4\n';
  const at = objs.map((o, i) => { const pos = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return pos; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('');
  return out + `trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
};
