// Generic estimator, v0.2 candidate. Prices are integer minor currency units.
const record=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const idOK=x=>typeof x==="string"&&/^[A-Za-z][A-Za-z0-9_]*$/.test(x)&&!["constructor","prototype","base"].includes(x);
const priceOK=x=>x===null||(Number.isSafeInteger(x)&&x>=0);
const textOK=x=>typeof x==="string"&&x.trim().length>0;
function choiceOK(f,v){return typeof v==="string"&&f.options.some(o=>o.id===v)}
function numOK(f,v){return Number.isSafeInteger(v)&&v>=f.min&&v<=f.max&&(v-f.min)%(f.step??1)===0}
export function validateCatalog(c){
  if(!record(c)||!textOK(c.version)||!Array.isArray(c.fields)||!c.fields.length)throw new TypeError("Invalid catalog");
  if(c.currency!==undefined&&c.currency!=="USD")throw new TypeError("Only USD is supported in v0.1");
  if(c.basePrice!==undefined&&!priceOK(c.basePrice))throw new TypeError("Invalid base price");
  const seen=new Map();
  for(const f of c.fields){
    if(!record(f)||!idOK(f.id)||seen.has(f.id)||!textOK(f.label)||!["number","choice","multi"].includes(f.type))throw new TypeError("Invalid or duplicate field");
    if(f.required!==undefined&&typeof f.required!=="boolean")throw new TypeError("Invalid required flag");
    if(f.when!==undefined){
      if(!record(f.when)||!Object.keys(f.when).length)throw new TypeError("Invalid condition");
      for(const [key,raw] of Object.entries(f.when)){
        const dep=seen.get(key), vals=Array.isArray(raw)?raw:[raw];
        if(!dep||dep.type==="multi"||!vals.length||new Set(vals).size!==vals.length||!vals.every(v=>dep.type==="number"?numOK(dep,v):choiceOK(dep,v)))throw new TypeError("Invalid condition reference or value");
      }
    }
    if(f.type==="number"){
      const step=f.step??1, included=f.included??0;
      if(!Number.isSafeInteger(f.min)||!Number.isSafeInteger(f.max)||f.min<0||f.max<f.min||!Number.isSafeInteger(step)||step<=0||!Number.isSafeInteger(included)||included<0||included>f.min)throw new TypeError("Invalid numeric range");
      if(f.unitPrice!==undefined&&(!priceOK(f.unitPrice)||(f.unitPrice!==null&&!Number.isSafeInteger((f.max-included)*f.unitPrice))))throw new TypeError("Invalid unit price");
      if(f.default!==undefined&&!numOK(f,f.default))throw new TypeError("Invalid numeric default");
    }else{
      if(!Array.isArray(f.options)||!f.options.length)throw new TypeError("Missing options");
      const opts=new Set();
      for(const o of f.options){if(!record(o)||!idOK(o.id)||opts.has(o.id)||!textOK(o.label)||(o.price!==undefined&&!priceOK(o.price)))throw new TypeError("Invalid or duplicate option");opts.add(o.id)}
      if(f.default!==undefined&&(f.type==="choice"?!choiceOK(f,f.default):!Array.isArray(f.default)||new Set(f.default).size!==f.default.length||!f.default.every(v=>choiceOK(f,v))))throw new TypeError("Invalid option default");
    }
    seen.set(f.id,f);
  }
  return c;
}

export function estimate(catalog, answers = {}) {
  validateCatalog(catalog);
  if(!record(answers))throw new TypeError("Invalid answers");
  const selections = Object.create(null), lines = [], errors = [], manual = [], visibleFields=[];
  let total = 0;
  const ids = new Set();
  function add(field, label, amount) {
    if (amount === null) { manual.push({field, label}); return; }
    if (!Number.isSafeInteger(amount) || amount < 0 || !Number.isSafeInteger(total + amount)) throw new RangeError("Invalid catalog price");
    total += amount; lines.push({field, label, amount});
  }
  if (catalog.basePrice !== undefined) add("base", "Base price", catalog.basePrice);
  for (const f of catalog.fields) {
    if (typeof f.id !== "string" || ids.has(f.id)) throw new TypeError("Duplicate or invalid field");
    if (f.when && Object.keys(f.when).some(k => !ids.has(k))) throw new TypeError("Conditions must reference earlier fields");
    ids.add(f.id);
    if (f.when && !Object.entries(f.when).every(([k,v]) => (Array.isArray(v) ? v : [v]).includes(selections[k]))) continue;
    visibleFields.push(f.id);
    let val = Object.hasOwn(answers, f.id) ? answers[f.id] : f.default;
    if (val === undefined || val === null || val === "") { if (f.required) errors.push({field:f.id,message:"Choose an option"}); continue; }
    if (f.type === "number") {
      if (!Number.isSafeInteger(val) || val < f.min || val > f.max || (val-f.min) % (f.step ?? 1) !== 0) { errors.push({field:f.id,message:"Enter a valid value"}); continue; }
      selections[f.id]=val;
      add(f.id, f.label + ": " + val, (f.unitPrice === undefined || f.unitPrice === null) ? null : (val-(f.included ?? 0))*f.unitPrice);
    } else if (f.type === "choice" || f.type === "multi") {
      const choices = f.type === "multi" ? val : [val];
      if (!Array.isArray(choices) || (f.required && !choices.length) || new Set(choices).size !== choices.length || choices.some(v=>typeof v!=="string" || !f.options?.some(o=>o.id===v))) { errors.push({field:f.id,message:"Choose valid options"}); continue; }
      selections[f.id]=f.type === "multi" ? [...choices] : val;
      for (const id of choices) { const o=f.options.find(o=>o.id===id); add(f.id,o.label,o.price === undefined ? null : o.price); }
    } else throw new TypeError("Unsupported field type");
  }
  return {catalogVersion:catalog.version,currency:catalog.currency ?? "USD",selections,visibleFields,lines,manual,errors,subtotal:total,complete:errors.length===0,fullyPriced:errors.length===0&&manual.length===0};
}
