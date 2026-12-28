// node land-and-type-build/check_labels.js   (in the clone): the rules a score label must keep
const f=require('../docs/lib/streams/labels.js'),A=require('assert');
let o=f.find('Wild trout stream, class III (brook trout) (VA DWR): Silver Creek · VA DWR stocked it 6x in 2026, last Oct 6, 2026 (Brown Trout, Tiger Trout)','',[],'Tye River');
A(!o.des.B&&o.near.B&&o.st.N&&!o.wild);        // a side creek's listing isn't the river's
o=f.find('Wild trout stream, class I (brook trout) (VA DWR): St. Marys River, 10SMR-02 · X fish sample 2020: brown trout','B:0:u2',['r'],'Saint Marys River');
A(o.des.B&&o.conf.N.y===2020&&/2 mi upstream/.test(o.near.B));
A(f.find("on Virginia's trout stocking plan (special regulation, BKT)",'',[],'').special);
A(f.words('Wild','')==='Wild trout, species not confirmed');console.log('labels ok');
