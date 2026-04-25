import { useState, useEffect } from 'react';
import { Target, Zap, Shield, Activity, Search, Crosshair, AlertTriangle } from 'lucide-react';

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
    <div className="min-h-screen bg-black text-green-500 font-mono p-4 overflow-hidden relative">
      {/* Background Scanlines */}
      <div className="absolute inset-0 pointer-events-none opacity-10 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]"></div>
      
      {/* HUD Frame */}
      <div className="max-w-6xl mx-auto h-[90vh] border-2 border-green-900/50 rounded-lg p-6 flex flex-col gap-6 relative bg-green-900/5 backdrop-blur-sm">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-green-900/50 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center border border-green-500 animate-pulse">
              <Crosshair size={24} className="text-green-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tighter uppercase italic">Scouter v2.0-DBZ</h1>
              <p className="text-xs text-green-700">TARGET ACQUISITION SYSTEM // API-CONNECTED</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-green-700">SYSTEM TIME</div>
            <div className="text-xl">{new Date().toLocaleTimeString()}</div>
          </div>
        </div>

        <div className="flex flex-1 gap-6 flex-col md:flex-row min-h-0">
          {/* Target Selection Panel */}
          <div className="w-full md:w-1/3 flex flex-col gap-4 border-r border-green-900/30 pr-6 overflow-hidden">
            <div className="space-y-4">
              <h2 className="text-sm font-bold uppercase text-green-700 flex items-center gap-2">
                <Search size={16} /> Radar Sweep
              </h2>
              
              <div className="relative">
                <input
                  type="text"
                  placeholder="SEARCH NAME..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-green-500/5 border border-green-900/50 p-2 pl-8 text-xs focus:outline-none focus:border-green-500 text-green-400 placeholder-green-900"
                />
                <Search size={14} className="absolute left-2 top-2.5 text-green-900" />
              </div>
            </div>

            <div className="flex flex-col gap-2 overflow-y-auto custom-scrollbar flex-1 pr-2">
              <div className="text-[10px] text-green-900 mb-2">MATCHING SIGNATURES: {filteredCharacters.length}</div>
              {filteredCharacters.map((char) => (
                <button
                  key={char.id}
                  onClick={() => handleCharSelect(char)}
                  className={`p-3 text-left border transition-all ${
                    selectedChar?.id === char.id 
                      ? 'bg-green-500/20 border-green-400 text-green-200' 
                      : 'border-green-900/30 hover:bg-green-500/5 text-green-700 hover:text-green-500'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-xs">{char.name}</span>
                    <span className="text-[9px] opacity-50">{char.race}</span>
                  </div>
                </button>
              ))}
              {filteredCharacters.length === 0 && (
                <div className="text-xs text-red-900 italic border border-red-900/20 p-4 bg-red-900/5">
                  NO KI SIGNATURES DETECTED
                </div>
              )}
            </div>
          </div>

          {/* Analysis Main Panel */}
          <div className="flex-1 relative flex flex-col gap-8">
            {isScanning ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-10 backdrop-blur-sm">
                <div className="text-center">
                  <div className="w-24 h-24 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <div className="text-2xl animate-pulse tracking-widest text-green-400">ANALYZING KI SIGNATURE...</div>
                </div>
              </div>
            ) : null}

            {selectedChar && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
                {/* Profile */}
                <div className="flex flex-col gap-4 overflow-hidden">
                  <div className="relative group flex-shrink-0">
                    <div className="absolute -inset-1 bg-green-500/20 blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
                    <img 
                      src={currentImage} 
                      alt={currentName}
                      className="w-full h-48 object-contain rounded border border-green-900/30 bg-black/40 p-4 transition-all duration-500"
                    />
                    {selectedTransformation && (
                      <div className="absolute top-2 right-2 bg-red-500/80 text-black px-2 py-0.5 text-[8px] font-bold skew-x-12">
                        TRANSFORMED
                      </div>
                    )}
                  </div>

                  {/* Transformations Selector */}
                  <div className="flex flex-col gap-2">
                    <div className="text-[9px] text-green-700 uppercase border-b border-green-900/30 pb-1 flex justify-between font-bold">
                      <span>FORM SELECTOR</span>
                      <span className="text-green-500/50">{selectedChar.transformations?.length || 0} FORMS FOUND</span>
                    </div>
                    <div className="flex gap-1 overflow-x-auto pb-2 custom-scrollbar">
                      <button
                        onClick={() => handleTransformationSelect(null)}
                        className={`px-2 py-1 text-[9px] border flex-shrink-0 transition-all font-bold ${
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
                          className={`px-2 py-1 text-[9px] border flex-shrink-0 transition-all font-bold ${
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

                  {/* KI MODULATION CONTROLS */}
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setPowerMultiplier(prev => Math.max(0.1, prev - 0.2))}
                      className="flex-1 border border-blue-900/50 bg-blue-900/10 text-[9px] py-1 hover:bg-blue-500/20 transition-colors uppercase font-bold"
                    >
                      Suppress Ki
                    </button>
                    <button 
                      onClick={() => setPowerMultiplier(prev => prev + 0.5)}
                      className="flex-1 border border-red-900/50 bg-red-900/10 text-[9px] py-1 hover:bg-red-500/20 transition-colors uppercase font-bold animate-pulse"
                    >
                      Power Up!!
                    </button>
                    <button 
                      onClick={() => setPowerMultiplier(1)}
                      className="border border-green-900/50 px-3 text-[9px] hover:bg-green-500/10 uppercase font-bold text-green-700"
                    >
                      RESET
                    </button>
                  </div>
                  
                  <div>
                    <div className="text-xs text-green-700 uppercase">Selected Target</div>
                    <div className="text-3xl font-black italic tracking-tighter text-green-400 leading-none mb-1">{currentName}</div>
                    <p className="text-[9px] text-green-600/70 leading-tight h-16 overflow-y-auto italic pr-2 custom-scrollbar">
                      {selectedChar.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-auto">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-500/10 border border-green-500/30 rounded">
                        <Target size={16} />
                      </div>
                      <div className="flex-1">
                        <div className="text-[8px] text-green-700 uppercase">Origin</div>
                        <div className="text-sm truncate">{selectedChar.race}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-500/10 border border-green-500/30 rounded">
                        <Activity size={16} />
                      </div>
                      <div className="flex-1">
                        <div className="text-[8px] text-green-700 uppercase">Gender</div>
                        <div className="text-sm">{selectedChar.gender}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stats visualization */}
                <div className="flex flex-col gap-6 overflow-hidden">
                  <div className="bg-green-500/5 border border-green-500/20 p-6 rounded-lg space-y-8 flex-1 flex flex-col">
                    <div>
                      <div className="flex justify-between items-end mb-2">
                        <div className="text-xs text-green-700 uppercase tracking-widest italic font-bold">Ki Signal</div>
                        <div className={`text-4xl font-bold font-mono tracking-widest ${selectedTransformation || powerMultiplier > 1 ? 'text-red-500' : 'text-green-400'}`}>
                          {displayedPower.toLocaleString()}
                        </div>
                      </div>
                      <div className="h-6 bg-green-950 rounded border border-green-500/20 p-1 relative">
                        <div 
                          className={`h-full transition-all duration-300 ${selectedTransformation || powerMultiplier > 1 ? 'bg-gradient-to-r from-red-800 via-orange-500 to-red-400' : 'bg-gradient-to-r from-green-600 via-yellow-500 to-red-600'}`}
                          style={{ width: `${Math.min((displayedPower / (parseKi(selectedTransformation ? selectedTransformation.ki : selectedChar.ki) * (powerMultiplier > 1 ? powerMultiplier : 1))) * 100, 100)}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between mt-1">
                        <span className="text-[8px] text-green-900">MAX_STATED: {currentKiText}</span>
                        <span className="text-[8px] text-green-900">MODIFIER: x{powerMultiplier.toFixed(1)}</span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="text-[10px] text-green-700 uppercase border-b border-green-900/30 pb-1">System Analysis</div>
                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <div className="flex justify-between text-[10px] text-green-500/70 uppercase">
                            <span className="flex items-center gap-1"><Zap size={10} /> Max Ki</span>
                            <span className="text-green-400">{selectedChar.maxKi}</span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-[10px] text-green-500/70 uppercase">
                            <span className="flex items-center gap-1"><Shield size={10} /> Affiliation</span>
                            <span className="text-green-400 truncate ml-2">{selectedChar.affiliation}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-auto pt-4">
                      <div className="bg-red-900/10 border border-red-900/30 p-3 rounded text-[10px] text-red-400/80 animate-pulse italic">
                        CORE FREQUENCY: {Math.random().toFixed(4)} GHz <br/>
                        NEURAL OVERLOAD RISK: { (displayedPower > 50000000 ? 'HIGH' : 'LOW') }
                      </div>
                    </div>
                  </div>

                  {/* Decorative Grid */}
                  <div className="grid grid-cols-8 gap-1 h-12 opacity-20">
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
        <div className="border-t border-green-900/50 pt-4 flex justify-between text-[10px] text-green-700">
          <div>REMOTE DATABASE: DRAGONBALL-API.COM // STATUS: CONNECTED</div>
          <div className="animate-pulse flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
            REC. DATA FLOW: {(Math.random() * 100).toFixed(2)} KB/S
          </div>
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #064e3b; border-radius: 2px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #059669; }
      `}</style>
    </div>
  );
}

export default App;