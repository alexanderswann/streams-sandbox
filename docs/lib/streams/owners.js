// Who owns one parcel in Virginia: looked up live for the one spot tapped, never bundled, never searched by name.
// owners.owner(parcel, lat, lon) -> {st, ...}: st is "ok" (owner, src, asof, old, lot), "nolookup" (why) or "norecord" (why);
// it throws when the service can't be reached. Only the owner's name is asked for: no address, no phone.
// Two kinds of source, the newest official one for each county or city (checked 2026-12-26):
//   LIVE   the county's own published parcel service, asked at the spot
//   TABLE  the state's (VGIN) 2022 copy of the county's land book, hosted by VIMS, asked by today's parcel number. Never by
//          VGIN_QPID: today's lines carry new ones, and in a Rockbridge test all 384 of 384 joined to the wrong parcel.
(function (root) {
  "use strict";
  const LINES = "https://vginmaps.vdem.virginia.gov/arcgis/rest/services/VA_Base_Layers/VA_Parcels/FeatureServer/0";
  const VIMS = "https://cmap22.vims.edu/arcgis/rest/services/VirginiaAndBaywide/VirginiaParcelsAndTables/MapServer/";
  const A = "https://services", R = "/arcgis/rest/services/";
  // the regional commission's public copies of three counties' parcels (posted Sept 2026; they give no terms and no record date,
  // so the year here is that of the newest sale in them; checked 2026-12-27 at 12 parcels each in Culpeper and Madison)
  const RR = A + "9.arcgis.com/qoIL2Yd5pjdAD2CP" + R + "WIP_Tool_Update_September2026_WFL1/FeatureServer/", RRC = "Rappahannock-Rapidan Regional Commission's copy of the county's parcels";
  // FIPS: [publisher, layer, owner fields (first and last names of one owner joined by "+"), as of ("" = the layer's own edit date),
  //        1 = an old copy]
  const LIVE = {
    51001: ["Accomack County", A + "2.arcgis.com/WI8dxiMINK74milM" + R + "Cadastral_Public_View/FeatureServer/7", ["Owner1", "Owner2"], ""],
    51003: ["Albemarle County", A + "2.arcgis.com/khVz7mitcPJHUnlM" + R + "redacted_parcels/FeatureServer/0", ["owner", "owner2"], ""],
    51015: ["Augusta County", "https://gis.co.augusta.va.us" + R + "Parcel_Test_2/MapServer/1", ["CAMRA.OWNERNAME"], "2025-06"],
    51017: ["Central Shenandoah Planning District", A + "2.arcgis.com/VkOe3q7u7LGe1XcE" + R + "BathCoVA_Parcels_20260529/FeatureServer/0", ["MLNAM+MFNAM"], "2026-05-29"],
    51023: ["Botetourt County", A + "6.arcgis.com/6h5xc2eGkGuRiFia" + R + "Parcels/FeatureServer/3", ["Owner1", "Owner2"], ""],
    51031: ["Campbell County", A + "1.arcgis.com/d6RVn1EQDwncFtWo" + R + "Parcel_Ownership/FeatureServer/6", ["NAME1", "NAME2"], ""],
    51036: ["Charles City County", A + "5.arcgis.com/7ELQsoO4nWXrJNri" + R + "Parcels_with_Sales_Valuation_and_Reports/FeatureServer/0", ["Owner_Line1"], ""],
    51041: ["Chesterfield County", A + "3.arcgis.com/TsynfzBSE6sXfoLq" + R + "Cadastral_ProdA/FeatureServer/3", ["OwnerName"], ""],
    51047: [RRC, RR + "118", ["Owner_Full", "CoOwner_Fu"], "2024", 1],
    51053: ["Dinwiddie County", A + ".arcgis.com/pXJ1hE8HkwpsRwne" + R + "Dinwiddie_Operational_Layers_view/FeatureServer/13", ["MLNAM+MFNAM"], ""],
    51061: ["Fauquier County", A + ".arcgis.com/oAoeYJ1kqmAwcEC2" + R + "Tax_Parcels_DL/FeatureServer/0", ["OWNERNME1", "Co_Owner2"], ""],
    51065: ["Fluvanna County", A + "6.arcgis.com/r1gSVrLMgENXcPiq" + R + "FluvannaCo_GIS_View/FeatureServer/2", ["MLNAM+MFNAM"], ""],
    51067: ["Franklin County", "https://gis.franklincountyva.gov" + R + "OpenDataServices/FranklinCoVA_TaxParcels/MapServer/0", ["owner_name"], null],
    51091: ["Highland County", A + "7.arcgis.com/nMfXWhdCyTwElIOK" + R + "Parcels_Temp/FeatureServer/0", ["OwnerName"], ""],
    51097: ["King and Queen County (hosted by VGIN)", A + "5.arcgis.com/3nxbJkEr3Ec1aN0g" + R + "KingAndQueen_WL_P/FeatureServer/11", ["AMNAME"], ""],
    51113: [RRC, RR + "121", ["MLNAM+MFNAM"], "2022", 1],
    51115: ["Mathews County", A + "5.arcgis.com/DvUHhhcJDK6FHDIv" + R + "Mathews_WL_P/FeatureServer/6", ["Owner1", "Owner2"], ""],
    51119: ["Middlesex County", A + "9.arcgis.com/UrElc2PRESEUr5jw" + R + "Parcels/FeatureServer/14", ["OwnerName", "OwnerName2"], ""],
    51121: ["Montgomery County", "https://maps.montva.com/server/rest/services/Land/Parcels_Public/MapServer/1", ["OWNER1", "OWNER2"], null],
    51127: ["New Kent County", A + "2.arcgis.com/wRTEaR3VIVeAhJdr" + R + "Parcels_Vision/FeatureServer/0", ["OWN_NAME1", "OWN_NAME2"], ""],
    51137: ["Orange County", "https://gis.orangecountyva.gov" + R + "PublicOpenData/OCVA_PublicFacing_Parcels_SPNAD83_2011/MapServer/17", ["AccountName"], null],
    51145: ["Powhatan County", A + "5.arcgis.com/nip9boeHfv9Av5yj" + R + "Tax_Parcels/FeatureServer/0", ["MLNAM+MFNAM"], ""],
    51153: ["Prince William County", "https://gisweb.pwcva.gov" + R + "GTS/Cadastral/MapServer/5", ["CAMA_OWNER_CUR"], null],
    51157: [RRC, RR + "123", ["RENAME"], null, 1],
    51171: ["Northern Shenandoah Valley Regional Commission's copy of the county's parcels", A + "3.arcgis.com/Xc1WHX1cdzveRoFl" + R + "NSVRC_RegionExplorer_WFL1/FeatureServer/58", ["MLNAM+MFNAM"], "2023-11-14", 1],
    51177: ["Spotsylvania County", "https://gis.spotsylvania.va.us" + R + "EagleView/Parcel_View/MapServer/1", ["FULLNAME"], null],
    51199: ["York County", "https://maps.yorkcounty.gov" + R + "AGOservices/Landrecords_Service/FeatureServer/7", ["ownerName"], null],
    51660: ["City of Harrisonburg", "https://gis.harrisonburgva.gov" + R + "CityServices/MyParcelTaxData/MapServer/0", ["Owner"], null],
    51680: ["City of Lynchburg", "https://mapviewer.lynchburgva.gov/ArcGIS/rest/services/OpenData/ODPDynamic/MapServer/41", ["Owner1", "Owner2"], null],
    51740: ["City of Portsmouth", A + "1.arcgis.com/nGsguNiHLn7MU4R4" + R + "Parcels_Real_Estate/FeatureServer/3", ["OWNER"], ""],
    51750: ["City of Radford", A + "2.arcgis.com/uBVNRnvxMutOfx4V" + R + "Real_Estate/FeatureServer/2", ["OWNER"], ""],
    51760: ["City of Richmond", A + "1.arcgis.com/k3vhq11XkBNeeOfM" + R + "Parcels/FeatureServer/0", ["OwnerName"], ""],
    51775: ["City of Salem", A + "7.arcgis.com/RL8aZgZHmJOdyNXk" + R + "TaxParcels/FeatureServer/5", ["owner"], ""],
    51840: ["City of Winchester", "https://gis.winchesterva.gov" + R + "Winchester/Parcels/MapServer/0", ["MLNAM+MFNAM"], null],
    5120752: ["Town of Culpeper", A + "1.arcgis.com/umAze4B28rywBpwB" + R + "Address_Parcel_Join_(VIEW)/FeatureServer/0", ["Owner_Full", "CoOwner_Fu"], ""]};
  // (Alexandria is left out: at 5 of 8 spots its account number was another one than the table has there)
  // FIPS: [table, owner fields, the table's parcel field, today's number it equals (P PARCELID, T PTM_ID), its date,
  //        "~" the same number but spaced differently / "#" a number field]
  const TABLE = {
    51005: [4, ["OWNER"], "CAMA_PIN", "P"], 51009: [6, ["MLNAM+MFNAM"], "MAP_NO", "P", "~"],
    51011: [7, ["Owner1", "Owner2"], "GIS_ACCOUN", "P", "~"], 51021: [12, ["MLNAM+MFNAM"], "MMAP", "T", "~"], 51520: [14, ["OWNER1", "OWNER2"], "PARCEL_NO_1", "T"],
    51025: [15, ["NAME"], "MapParcelID", "T"], 51027: [16, ["NAME"], "MAP", "T"], 51029: [17, ["NAME"], "PARC_ID", "P"], 51033: [19, ["MLNAM+MFNAM"], "MAP_PIN", "T"],
    51035: [20, ["OwnerName1", "OwnerName2"], "Parc_id", "P"], 51570: [27, ["OwnerName1", "OwnerName2"], "ParcelID", "P"], 51049: [31, ["owner_name"], "smapnum", "P"],
    51590: [32, ["OWNER1", "OWNER2"], "ACCOUNT", "P"], 51595: [34, ["OwnerName"], "MAP_PIN", "P"], 5127440: [39, ["Owner"], "ParcelNum", "P"],
    51063: [41, ["AccountName", "AccountName2"], "PARC_ID", "T"], 51620: [43, ["MLNAM+MFNAM"], "MAP_PIN", "P"], 51630: [46, ["LNAM+FNAM"], "GPIN", "P"],
    51640: [47, ["OwnerName1", "OwnerName2"], "parcel_id", "T"], 51071: [48, ["OWNER1", "OWNER2"], "RECNO", "P", "#"], 51077: [51, ["MLNAM_1+MFNAM_1"], "LABEL_1", "T"],
    51083: [54, ["OWNER_NAME_1", "OWNER_NAME_2"], "PRN", "P"], 51085: [56, ["OWN_NAME1", "OWN_NAME2"], "GPIN", "P"], 51089: [59, ["OwnrName"], "Map_Numb", "T"],
    51670: [61, ["Owner_Nam", "OwnerNam2"], "MAPNUM", "T"], 51093: [62, ["NAME1", "NAME2"], "TPIN", "P"], 51095: [63, ["Owner1", "Owner2"], "PIN", "P"],
    51099: [65, ["LNAM+FNAM"], "MAP", "P", "~"], 51101: [66, ["Owner1", "Owner2"], "MAP_PIN", "P"], 51111: [72, ["AccountNam"], "ParcelID", "T"],
    51685: [76, ["taxOwner1", "taxOwner2"], "LabelParce", "P"], 51690: [77, ["OWNRNAME"], "ACCTTEXT", "P"], 51117: [79, ["AccountNam"], "PRNText", "P"],
    51700: [84, ["OWNERNME1", "OWNERNME2"], "PARCELID", "P"], 51131: [86, ["OwnerName1", "OwnerName2"], "MAP_PIN", "T"], 51720: [88, ["LNAM+FNAM"], "MAP_PIN", "T"],
    51135: [89, ["RENAME"], "GPIN", "P"], 51141: [92, ["Owner_Name", "CoOwner_Na"], "SMAPNUM", "T"], 51735: [95, ["OWNRLAST+OWNRFRST"], "PARCID", "T"],
    51147: [98, ["RENAME"], "ACCOUNT", "P"], 51155: [101, ["owner1", "owner2"], "DXF_TEXT", "P"], 51159: [104, ["OWNERS"], "LINK", "T"],
    51770: [105, ["OWNER", "OWNER2"], "TAXID", "P"], 51161: [106, ["Owner1_Las+Owner1_Fir"], "ParcelID", "P"], 51163: [107, ["OWNERNAME"], "LABEL", "P"],
    51167: [109, ["RENAME", "RENAM2"], "REACCT", "P", "#"], 51169: [111, ["OWNER"], "ACCOUNT", "P", "#"], 51173: [113, ["NAME", "NAME2"], "ID", "T"],
    51175: [114, ["OWNER1", "OWNER2"], "PIN", "T"], 51790: [117, ["OWNER_LAST+OWNER_FIRS"], "PARCEL_IDA", "T"], 51800: [118, ["OWNER"], "NTI_PROPTAXNUM", "T"],
    51181: [119, ["Account_Name", "Account_Name2"], "MAP_PIN", "T"], 51183: [120, ["Name"], "MAP_PIN", "P"], 51185: [121, ["owner_name"], "REMAP", "P"],
    51191: [124, ["Owner", "Owner2"], "Parc_id", "P"], 51820: [125, ["MLNAM+MFNAM"], "MMAP", "T"], 51193: [126, ["NAME1", "NAME2"], "PARCEL_ID_", "P", "~"],
    51830: [127, ["CurrentOwn"], "GPin", "P"], 51195: [129, ["PrimaryOwn"], "PARCEL_ID", "P"], 51197: [130, ["NAME1", "NAME2"], "SMAPNUM", "P"]};
  // its terms forbid reuse, so the name is not shown even where the state's table has one
  const TERMS = {51019: "Bedford County", 51057: "Essex County", 51165: "Rockingham County", 51187: "Warren County"};
  const q = s => "'" + String(s).replace(/'/g, "''") + "'";
  const norm = s => String(s == null ? "" : s).toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  async function ask(url, p, ms) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 12000);
    try {
      const r = await fetch(url + "/query?" + new URLSearchParams(Object.assign({f: "json", returnGeometry: "false"}, p)), {signal: c.signal});
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      if (j.error) throw new Error(j.error.message || "service error");
      return j.features || [];
    } finally { clearTimeout(t); }
  }
  const at = (lat, lon) => ({geometry: lon.toFixed(6) + "," + lat.toFixed(6), geometryType: "esriGeometryPoint", inSR: "4326", spatialRel: "esriSpatialRelIntersects"});
  const cols = own => own.flatMap(f => f.split("+")).join(",");
  const names = (a, own) => own.map(f => f.split("+").map(k => String(a[k] == null ? "" : a[k]).trim()).filter(Boolean).join(" ").replace(/\s+/g, " "))
    .filter((x, i, l) => /[A-Za-z]{2}/.test(x) && l.indexOf(x) === i).join("; ");
  const edits = {};
  const editDate = url => edits[url] || (edits[url] = fetch(url + "?f=json").then(r => r.json()).then(m => {
    const d = (m.editingInfo || {}).dataLastEditDate || (m.editingInfo || {}).lastEditDate;
    return d ? new Date(d).toISOString().slice(0, 10) : null;
  }).catch(() => { delete edits[url]; return null; }));
  // the state's two numbers for a parcel, in one format, name different lots (38-10-B, 38 10 A). In Rockbridge that is a lot
  // taxed with another one: lots A, B and C measure 93 acres together and the land book bills A for 91 (checked 2026-12-26)
  const clash = f => { const a = norm(f.PARCELID).split(" "), b = norm(f.PTM_ID).split(" ");
    return a.length > 1 && a.length === b.length && a[0] === b[0] && a.join() !== b.join(); };
  // the owner of a parcel f ({FIPS, LOCALITY, PARCELID, PTM_ID}) at a spot
  async function owner(f, lat, lon) {
    const id = +f.FIPS, live = LIVE[id], tab = TABLE[id];
    if (TERMS[id]) return {st: "nolookup", why: `${TERMS[id]}'s terms don't allow its owner records to be shown here.`};
    if (!live && !tab) return {st: "nolookup", why: `${f.LOCALITY} doesn't publish owner names in a form this map can look up.`};
    let rows, own, src, asof = null, old = false;
    if (live) {
      own = live[2]; src = live[0];
      let d;
      [rows, d] = await Promise.all([ask(live[1], Object.assign({outFields: cols(own)}, at(lat, lon))), live[3] === "" ? editDate(live[1]) : live[3]]);
      asof = d; old = !!live[4];
    } else {
      const [t, o, key, which, how] = tab, n = which === "P" ? f.PARCELID : f.PTM_ID;
      if (!norm(n)) return {st: "norecord", why: "This parcel has no number in the state's map."};
      if (how === "#" && !/^\d+$/.test(n)) return {st: "norecord", why: "Its parcel number isn't in the owner table."};
      own = o; old = true;
      src = `${f.LOCALITY}'s land book, state copy (VGIN), hosted by VIMS`;
      const where = how === "#" ? `${key}=${+n}` : how === "~" ? `${key} LIKE ${q("%" + norm(n).split(" ").join("%") + "%")}` : `${key}=${q(n)}`;
      rows = (await ask(VIMS + t, {where, outFields: [cols(own), key, "DateProcessed"].join(",")}, 20000));
      if (how === "~") rows = rows.filter(r => norm(r.attributes[key]) === norm(n));
      const d = rows[0] && String(rows[0].attributes.DateProcessed || "");
      asof = /^\d{8}$/.test(d) ? d.slice(0, 4) + "-" + d.slice(4, 6) + "-" + d.slice(6) : "2022";
    }
    const all = [...new Set(rows.map(r => names(r.attributes, own)).filter(Boolean))];
    if (!rows.length) return {st: "norecord", src, asof, why: tab && !live ? `Its number isn't in the ${asof.slice(0, 4)} table (split, merged or renumbered since?).` : "The county's service has no record at this spot."};
    if (!all.length) return {st: "norecord", src, asof, why: "The record has no owner's name."};
    if (all.length > 1) return {st: "norecord", src, asof, why: `The source has ${all.length} different records for this parcel.`};
    return {st: "ok", owner: all[0], src, asof, old, lot: !live && clash(f) ? norm(f.PTM_ID) : null};
  }
  root.owners = {owner, clash, LINES, RAPP: RR + "123", LIVE, TABLE, TERMS, ask, at, norm};
})(typeof window !== "undefined" ? window : globalThis);
