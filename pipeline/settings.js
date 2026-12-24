// Writes data/settings.json, which the Python version reads, from the settings in engine/engine.js.
const E=require('../engine/engine.js');require('fs').writeFileSync(__dirname+'/../data/settings.json',JSON.stringify({levers:E.LEVERS,params:E.PARAMS,plans:E.PLANS,shocks:E.SHOCKS}));
