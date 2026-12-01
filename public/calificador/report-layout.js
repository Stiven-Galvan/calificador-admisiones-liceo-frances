export function normalizeReportLayout(html,css){
 const doc=new DOMParser().parseFromString(html,'text/html');
 doc.querySelectorAll('.institution-letterhead,.print-frame,.report-institution,.report-footer,.report-endnote').forEach(node=>node.remove());
 const main=doc.querySelector('main')||doc.body;
 const identity=doc.createElement('div');identity.className='report-institution';
 const name=doc.createElement('strong');name.textContent='Liceo Francés Jean Du Plessis';
 const subtitle=doc.createElement('span');subtitle.textContent='Proceso de admisión';identity.append(name,subtitle);
 const footer=doc.createElement('div');footer.className='report-endnote';footer.textContent='Liceo Francés Jean Du Plessis · Informe de admisión';
 main.prepend(identity);main.append(footer);
 const style=doc.createElement('style');style.textContent=css;doc.head.append(style);
 return '<!doctype html>\n'+doc.documentElement.outerHTML;
}
