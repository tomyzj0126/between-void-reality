const fs = require('fs');
let code = fs.readFileSync('src/game/Audio.ts', 'utf-8');
code = code.replace(/gain\.connect\(this\.sfxGain\!\)/g, 'gain.connect(this.masterGain)');
code = code.replace(/(\w+)\s+(\w+)\s*
\s*this\.sfxGain!;/g, '$1 $2
        $2.connect(this.masterGain);');
fs.writeFileSync('src/game/Audio.ts', code);
