// One palette for CSS and the spatial canvas; system fonts need no network.
export const DESIGN={bg:'#08151D',surface:'#122832',raised:'#1B3742',text:'#EDF5F7',muted:'#AFC1CA',accent:'#6BD4C3',attention:'#E5B46B',border:'#36515D',focus:'#B5F1E6',
  font:'"Segoe UI", system-ui, sans-serif',bodySize:'14px',controlSize:'13px',radius:'12px',controlRadius:'8px',gap:'12px',spaceXs:'6px',spaceSm:'10px',spaceMd:'15px',spaceLg:'24px'};
export function installDesign(root){for(const [key,value] of Object.entries(DESIGN))root.style.setProperty('--'+key,value);}
export function presentation({immersive=false,preview=false}={}){return {spatialVisible:immersive||preview,desktopVisible:!immersive,preview:!immersive&&preview};}
