import { useState, useEffect, useRef } from 'react';
import { Target, Activity, Search, Crosshair, AlertTriangle } from 'lucide-react';

interface Transformation {
  id: number;
  name: string;
  image: string;
  ki: string;
}

interface Character {
  id: number;
  name: string;
  ki: string;
  maxKi: string;
  race: string;
  gender: string;
  description: string;
  image: string;
  affiliation: string;
  transformations?: Transformation[];
}

const MatrixBackground = ({ characters }: { characters: Character[] }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const fontSize = 12;
    const columns = Math.floor(canvas.width / 50); 
    const drops: number[] = new Array(columns).fill(1);
    
    const baseNames = ['GOKU', 'VEGETA', 'FRIEZA', 'TRUNKS', 'GOHAN', 'CELL', 'MAJIN BUU'];

    const draw = () => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#16a34a'; 
      ctx.font = `bold ${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const charList = characters.length > 0 ? characters : [];
        const name = charList.length > 0 
          ? charList[Math.floor(Math.random() * charList.length)].name.toUpperCase() 
          : baseNames[Math.floor(Math.random() * baseNames.length)];
        
        ctx.fillText(name, i * 80, drops[i] * fontSize);

        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i] += 1;
      }
    };

    const interval = setInterval(draw, 50);
    return () => {
      clearInterval(interval);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [characters]);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none opacity-20 z-0" />;
};

function App() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [selectedTransformation, setSelectedTransformation] = useState<Transformation | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [displayedPower, setDisplayedPower] = useState(0);
  const [powerMultiplier, setPowerMultiplier] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCharacters = async () => {
      try {
        const response = await fetch('https://dragonball-api.com/api/characters?limit=60');
        if (!response.ok) throw new Error('Failed to fetch from Frieza Force servers');
        const data = await response.json();
        const characterList = data.items || data;
        setCharacters(characterList);
        if (characterList.length > 0) {
          fetchFullCharacter(characterList[0].id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };
    fetchCharacters();
  }, []);

  const fetchFullCharacter = async (id: number) => {
    setIsScanning(true);
    setDisplayedPower(0);
    setPowerMultiplier(1);
    try {
      const response = await fetch(`https://dragonball-api.com/api/characters/${id}`);
      if (!response.ok) throw new Error('Failed to fetch character details');
      const data = await response.json();
      setSelectedChar(data);
      setSelectedTransformation(null); 
      setIsScanning(false);
    } catch (err) {
      console.error(err);
      setIsScanning(false);
    }
  };

  const parseKi = (kiString: string) => {
    if (!kiString) return 0;
    let clean = kiString.toLowerCase().replace(/\./g, '').trim();
    
    if (clean.includes('billion')) {
      return parseFloat(clean) * 1000000000;
    }
    if (clean.includes('million')) {
      return parseFloat(clean) * 1000000;
    }
    if (clean.includes('quadrillion')) {
        return parseFloat(clean) * 1000000000000000;
    }
    return parseInt(clean.replace(/[^0-9]/g, '')) || 0;
  };

  const handleCharSelect = (char: Character) => {
    fetchFullCharacter(char.id);
  };

  const handleTransformationSelect = (trans: Transformation | null) => {
    setIsScanning(true);
    setDisplayedPower(0);
    setPowerMultiplier(1);
    setTimeout(() => {
      setSelectedTransformation(trans);
      setIsScanning(false);
    }, 800);
  };

  useEffect(() => {
    if (!isScanning && selectedChar) {
      const targetKi = selectedTransformation ? selectedTransformation.ki : selectedChar.ki;
      const basePower = parseKi(targetKi);
      const targetPower = basePower * powerMultiplier;
      
      if (displayedPower < targetPower) {
        const interval = setInterval(() => {
          setDisplayedPower(prev => {
            const increment = Math.ceil(targetPower / 25);
            const next = prev + increment;
            if (next >= targetPower) {
              clearInterval(interval);
              return targetPower;
            }
            return next;
          });
        }, 30);
        return () => clearInterval(interval);
      } else if (displayedPower > targetPower) {
        setDisplayedPower(targetPower);
      }
    }
  }, [isScanning, selectedChar, selectedTransformation, displayedPower, powerMultiplier]);

  const filteredCharacters = characters.filter(char => 
    char.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const currentImage = selectedTransformation ? selectedTransformation.image : selectedChar?.image;
  const currentName = selectedTransformation ? selectedTransformation.name : selectedChar?.name;
  const currentKiText = selectedTransformation ? selectedTransformation.ki : selectedChar?.ki;

  if (loading) return (
    <div className="min-h-screen bg-black flex items-center justify-center font-mono text-green-500">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
        <div className="text-2xl animate-pulse tracking-widest uppercase">Initializing HUD...</div>
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-black flex items-center justify-center font-mono">
      <div className="text-red-500 text-xl flex flex-col items-center gap-4">
        <AlertTriangle size={48} />
        <div>SYSTEM ERROR: {error}</div>
        <button onClick={() => window.location.reload()} className="text-sm border border-red-500 px-4 py-2 hover:bg-red-500/10">RETRY CONNECTION</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-black text-green-500 font-mono p-2 md:p-4 overflow-x-hidden relative">
      <MatrixBackground characters={characters} />
      {/* Background Scanlines */}
      <div className="absolute inset-0 pointer-events-none opacity-10 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%] z-50"></div>
      
      {/* HUD Frame */}
      <div className="max-w-6xl mx-auto min-h-[95vh] md:h-[90vh] border-2 border-green-900/50 rounded-lg p-3 md:p-6 flex flex-col gap-4 md:gap-6 relative bg-green-900/5 backdrop-blur-sm overflow-hidden">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-green-900/50 pb-3 md:pb-4">
          <div className="flex items-center gap-2 md:gap-3">
            <div className="w-8 h-8 md:w-12 md:h-12 bg-green-500/10 rounded-full flex items-center justify-center border border-green-500 animate-pulse">
              <Crosshair size={18} className="text-green-400" />
            </div>
            <div>
              <h1 className="text-lg md:text-2xl font-bold tracking-tighter uppercase italic leading-none">Scouter v2.0</h1>
              <p className="text-[8px] md:text-xs text-green-700">TARGET ACQUISITION // API-V3</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[8px] text-green-700 uppercase">System Time</div>
            <div className="text-xs md:text-xl">{new Date().toLocaleTimeString()}</div>
          </div>
        </div>

        <div className="flex flex-1 gap-4 md:gap-6 flex-col md:flex-row min-h-0 overflow-hidden">
          {/* Target Selection Panel */}
          <div className="w-full md:w-1/3 flex flex-col gap-3 md:gap-4 border-b md:border-b-0 md:border-r border-green-900/30 pb-4 md:pb-0 md:pr-6 overflow-hidden max-h-[30vh] md:max-h-none">
            <div className="space-y-3">
              <h2 className="text-[10px] md:text-sm font-bold uppercase text-green-700 flex items-center gap-2">
                <Search size={14} /> Radar Sweep
              </h2>
              
              <div className="relative">
                <input
                  type="text"
                  placeholder="SEARCH NAME..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-green-500/5 border border-green-900/50 p-1.5 md:p-2 pl-7 md:pl-8 text-[10px] md:text-xs focus:outline-none focus:border-green-500 text-green-400 placeholder-green-900"
                />
                <Search size={12} className="absolute left-2 top-2 md:top-2.5 text-green-900" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 md:gap-2 overflow-y-auto custom-scrollbar flex-1 pr-1 md:pr-2">
              <div className="text-[8px] md:text-[10px] text-green-900 mb-1">SIGNATURES: {filteredCharacters.length}</div>
              {filteredCharacters.map((char) => (
                <button
                  key={char.id}
                  onClick={() => handleCharSelect(char)}
                  className={`p-2 md:p-3 text-left border transition-all ${
                    selectedChar?.id === char.id 
                      ? 'bg-green-500/20 border-green-400 text-green-200' 
                      : 'border-green-900/30 hover:bg-green-500/5 text-green-700 hover:text-green-500'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[10px] md:text-xs truncate">{char.name}</span>
                    <span className="text-[8px] opacity-50 ml-2 shrink-0">{char.race}</span>
                  </div>
                </button>
              ))}
              {filteredCharacters.length === 0 && (
                <div className="text-[10px] text-red-900 italic border border-red-900/20 p-3 bg-red-900/5">
                  NO SIGNATURES
                </div>
              )}
            </div>
          </div>

          {/* Analysis Main Panel */}
          <div className="flex-1 relative flex flex-col gap-4 md:gap-8 overflow-y-auto md:overflow-hidden custom-scrollbar pr-1">
            {isScanning ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-40 backdrop-blur-sm">
                <div className="text-center p-4">
                  <div className="w-16 h-16 md:w-24 md:h-24 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <div className="text-sm md:text-2xl animate-pulse tracking-widest text-green-400 font-bold">ANALYZING KI...</div>
                </div>
              </div>
            ) : null}

            {selectedChar && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8 h-full">
                {/* Profile Section */}
                <div className="flex flex-col gap-3 md:gap-4 overflow-hidden">
                  <div className="relative group flex-shrink-0">
                    <div className="absolute -inset-1 bg-green-500/20 blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
                    <img 
                      src={currentImage} 
                      alt={currentName}
                      className="w-full h-40 md:h-48 lg:h-56 object-contain rounded border border-green-900/30 bg-black/40 p-2 md:p-4 transition-all duration-500"
                    />
                    {selectedTransformation && (
                      <div className="absolute top-2 right-2 bg-red-500/80 text-black px-1.5 py-0.5 text-[7px] md:text-[8px] font-bold skew-x-12">
                        TRANSFORMED
                      </div>
                    )}
                  </div>

                  {/* Form Selector */}
                  <div className="flex flex-col gap-2">
                    <div className="text-[8px] md:text-[9px] text-green-700 uppercase border-b border-green-900/30 pb-1 flex justify-between font-bold">
                      <span>FORMS</span>
                      <span className="text-green-500/50">{selectedChar.transformations?.length || 0} DETECTED</span>
                    </div>
                    <div className="flex gap-1 overflow-x-auto pb-2 custom-scrollbar no-scrollbar-mobile">
                      <button
                        onClick={() => handleTransformationSelect(null)}
                        className={`px-2 py-1 text-[8px] md:text-[9px] border flex-shrink-0 transition-all font-bold ${
                          !selectedTransformation 
                            ? 'bg-green-500/30 border-green-400 text-green-100' 
                            : 'border-green-900/30 text-green-800'
                        }`}
                      >
                        BASE
                      </button>
                      {selectedChar.transformations?.map((trans) => (
                        <button
                          key={trans.id}
                          onClick={() => handleTransformationSelect(trans)}
                          className={`px-2 py-1 text-[8px] md:text-[9px] border flex-shrink-0 transition-all font-bold ${
                            selectedTransformation?.id === trans.id 
                              ? 'bg-red-500/30 border-red-500 text-red-100' 
                              : 'border-green-900/30 text-green-800 hover:border-green-500/50'
                          }`}
                        >
                          {trans.name.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Modulation Controls */}
                  <div className="flex gap-1 md:gap-2">
                    <button 
                      onClick={() => setPowerMultiplier(prev => Math.max(0.1, prev - 0.2))}
                      className="flex-1 border border-blue-900/50 bg-blue-900/10 text-[8px] md:text-[9px] py-1.5 hover:bg-blue-500/20 transition-colors uppercase font-bold"
                    >
                      Suppress
                    </button>
                    <button 
                      onClick={() => setPowerMultiplier(prev => prev + 0.5)}
                      className="flex-1 border border-red-900/50 bg-red-900/10 text-[8px] md:text-[9px] py-1.5 hover:bg-red-500/20 transition-colors uppercase font-bold animate-pulse"
                    >
                      Power Up!!
                    </button>
                    <button 
                      onClick={() => setPowerMultiplier(1)}
                      className="border border-green-900/50 px-2 md:px-3 text-[8px] md:text-[9px] hover:bg-green-500/10 font-bold"
                    >
                      RESET
                    </button>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="text-[8px] md:text-xs text-green-700 uppercase">Target Signature</div>
                    <div className="text-xl md:text-3xl font-black italic tracking-tighter text-green-400 leading-none truncate">{currentName}</div>
                    <p className="text-[8px] md:text-[9px] text-green-600/70 leading-tight h-12 md:h-16 overflow-y-auto italic pr-1 custom-scrollbar">
                      {selectedChar.description}
                    </p>
                  </div>
                </div>

                {/* Stats Section */}
                <div className="flex flex-col gap-4 md:gap-6 overflow-hidden">
                  <div className="bg-green-500/5 border border-green-500/20 p-4 md:p-6 rounded-lg flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex justify-between items-end mb-2">
                        <div className="text-[8px] md:text-xs text-green-700 uppercase tracking-widest italic font-bold">Ki Signal</div>
                        <div className={`text-xl md:text-4xl font-bold font-mono tracking-widest ${selectedTransformation || powerMultiplier > 1 ? 'text-red-500' : 'text-green-400'}`}>
                          {displayedPower.toLocaleString()}
                        </div>
                      </div>
                      <div className="h-4 md:h-6 bg-green-950 rounded border border-green-500/20 p-0.5 md:p-1 relative">
                        <div 
                          className={`h-full transition-all duration-300 ${selectedTransformation || powerMultiplier > 1 ? 'bg-gradient-to-r from-red-800 via-orange-500 to-red-400' : 'bg-gradient-to-r from-green-600 via-yellow-500 to-red-600'}`}
                          style={{ width: `${Math.min((displayedPower / (parseKi(selectedTransformation ? selectedTransformation.ki : selectedChar.ki) * Math.max(powerMultiplier, 1))) * 100, 100)}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between mt-1 text-[7px] md:text-[8px] text-green-900">
                        <span>LIMIT: {currentKiText}</span>
                        <span>MOD: x{powerMultiplier.toFixed(1)}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 md:gap-6">
                      <div className="space-y-1">
                        <div className="text-[8px] md:text-[10px] text-green-700 uppercase border-b border-green-900/30 pb-0.5">Max Potential</div>
                        <div className="text-[10px] md:text-xs text-green-400 truncate">{selectedChar.maxKi}</div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-[8px] md:text-[10px] text-green-700 uppercase border-b border-green-900/30 pb-0.5">Affiliation</div>
                        <div className="text-[10px] md:text-xs text-green-400 truncate">{selectedChar.affiliation}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mt-auto">
                      <div className="flex items-center gap-2">
                        <div className="p-1 md:p-2 bg-green-500/10 border border-green-500/30 rounded text-green-500/70">
                          <Target size={12} />
                        </div>
                        <div className="overflow-hidden">
                          <div className="text-[7px] text-green-700 uppercase leading-none">Race</div>
                          <div className="text-[9px] md:text-xs truncate">{selectedChar.race}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="p-1 md:p-2 bg-green-500/10 border border-green-500/30 rounded text-green-500/70">
                          <Activity size={12} />
                        </div>
                        <div className="overflow-hidden">
                          <div className="text-[7px] text-green-700 uppercase leading-none">Gender</div>
                          <div className="text-[9px] md:text-xs">{selectedChar.gender}</div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-green-900/20">
                      <div className="bg-red-900/10 border border-red-900/30 p-2 rounded text-[7px] md:text-[10px] text-red-400/80 animate-pulse italic text-center">
                        NEURAL OVERLOAD RISK: { (displayedPower > 50000000 ? 'HIGH' : 'LOW') }
                      </div>
                    </div>
                  </div>

                  {/* Decorative Grid - Hidden on small mobile */}
                  <div className="hidden sm:grid grid-cols-8 gap-1 h-8 md:h-12 opacity-20">
                    {Array.from({ length: 32 }).map((_, i) => (
                      <div key={i} className={`bg-green-500/40 ${Math.random() > 0.8 ? 'animate-ping' : ''}`}></div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer info */}
        <div className="border-t border-green-900/50 pt-3 md:pt-4 flex justify-between text-[7px] md:text-[10px] text-green-700">
          <div className="truncate pr-2">DATABASE: DB-API // STATUS: SYNCED</div>
          <div className="animate-pulse flex items-center gap-1 md:gap-2 shrink-0">
            <div className="w-1.5 h-1.5 md:w-2 md:h-2 bg-red-500 rounded-full"></div>
            DATA FLOW: {(Math.random() * 100).toFixed(1)} KB/S
          </div>
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 3px; height: 3px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #064e3b; border-radius: 2px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #059669; }
        @media (max-width: 768px) {
          .no-scrollbar-mobile::-webkit-scrollbar { display: none; }
          .no-scrollbar-mobile { -ms-overflow-style: none; scrollbar-width: none; }
        }
      `}</style>
    </div>
  );
}

export default App;