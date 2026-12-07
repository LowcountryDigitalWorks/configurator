// Generic estimator, v0.1. Prices are integer minor currency units.
export function estimate(catalog, answers = {}) {
  if (!catalog || typeof catalog.version !== "string" || !Array.isArray(catalog.fields)) throw new TypeError("Invalid catalog");
  const selections = Object.create(null), lines = [], errors = [], manual = [];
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
    let val = Object.hasOwn(answers, f.id) ? answers[f.id] : f.default;
    if (val === undefined || val === null || val === "") { if (f.required) errors.push({field:f.id,message:"Choose an option"}); continue; }
    if (f.type === "number") {
      if (!Number.isSafeInteger(val) || val < f.min || val > f.max || (val-f.min) % (f.step ?? 1) !== 0) { errors.push({field:f.id,message:"Enter a valid value"}); continue; }
      selections[f.id]=val;
      if (f.unitPrice !== undefined) add(f.id, f.label + ": " + val, f.unitPrice === null ? null : (val-(f.included ?? 0))*f.unitPrice);
    } else if (f.type === "choice" || f.type === "multi") {
      const choices = f.type === "multi" ? val : [val];
      if (!Array.isArray(choices) || (f.required && !choices.length) || new Set(choices).size !== choices.length || choices.some(v=>typeof v!=="string" || !f.options?.some(o=>o.id===v))) { errors.push({field:f.id,message:"Choose valid options"}); continue; }
      selections[f.id]=f.type === "multi" ? [...choices] : val;
      for (const id of choices) { const o=f.options.find(o=>o.id===id); add(f.id,o.label,o.price === undefined ? null : o.price); }
    } else throw new TypeError("Unsupported field type");
  }
  return {catalogVersion:catalog.version,currency:catalog.currency ?? "USD",selections,lines,manual,errors,subtotal:total,complete:errors.length===0,fullyPriced:errors.length===0&&manual.length===0};
}
