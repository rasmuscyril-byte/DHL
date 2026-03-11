import React, { useState, useEffect } from 'react';
import { User, Activity, Footprints, Plus, X, Check, Trash2, Loader2 } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';

// 1. Opsætning af cloud-database (Firebase)
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

const initialData = [
  {
    id: 1,
    name: 'DBU Fyn Stafet Hold 1 (DBU Fyn)',
    description: 'Mandag - 5 x 5 KM Stafet - Mandag',
    type: 'stafet',
    slots: ['Rasmus Cyril', '', '', '', ''],
  },
  {
    id: 2,
    name: 'DBU Fyn Stafet Hold 2 (DBU Fyn)',
    description: 'Mandag - 5 x 5 KM Stafet - Mandag',
    type: 'stafet',
    slots: ['', '', '', '', ''],
  },
  {
    id: 3,
    name: 'DBU Fyn Walk Hold 3 (DBU Fyn)',
    description: 'Mandag - 5 KM Walk - Mandag',
    type: 'walk',
    slots: ['', '', '', '', ''],
  },
];

export default function App() {
  const [teams, setTeams] = useState(initialData);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [editingSlot, setEditingSlot] = useState(null);
  const [inputValue, setInputValue] = useState('');

  // Log ind automatisk i baggrunden, for at få adgang til databasen
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Kunne ikke logge ind:", error);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // Lyt til ændringer i databasen live
  useEffect(() => {
    if (!user) return; // Vent på at vi er logget ind

    // Vi gemmer holdene i en fælles "public" mappe, så alle der har linket kan se dem
    const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'tilmeldinger', 'teamsDoc');

    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        setTeams(snapshot.data().teams);
      } else {
        // Hvis databasen er helt tom, opretter vi den med start-dataene
        setDoc(docRef, { teams: initialData });
      }
      setLoading(false);
    }, (error) => {
      console.error("Fejl ved hentning af data:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Funktion til at skubbe ændringer op i skyen
  const saveToDatabase = async (newTeams) => {
    if (!user) return;
    const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'tilmeldinger', 'teamsDoc');
    try {
      await setDoc(docRef, { teams: newTeams });
    } catch (error) {
      console.error("Kunne ikke gemme:", error);
    }
  };

  const handleStartEdit = (teamId, slotIndex) => {
    setEditingSlot({ teamId, slotIndex });
    setInputValue('');
  };

  const handleCancelEdit = () => {
    setEditingSlot(null);
    setInputValue('');
  };

  const handleSaveName = (teamId, slotIndex) => {
    if (inputValue.trim() === '') {
      handleCancelEdit();
      return;
    }

    const newTeams = teams.map(team => {
      if (team.id === teamId) {
        const newSlots = [...team.slots];
        newSlots[slotIndex] = inputValue.trim();
        return { ...team, slots: newSlots };
      }
      return team;
    });

    // Opdater lokalt og send til skyen
    setTeams(newTeams);
    saveToDatabase(newTeams);

    setEditingSlot(null);
    setInputValue('');
  };

  const handleRemoveName = (teamId, slotIndex) => {
    if (confirm('Er du sikker på, at du vil fjerne denne person?')) {
      const newTeams = teams.map(team => {
        if (team.id === teamId) {
          const newSlots = [...team.slots];
          newSlots[slotIndex] = '';
          return { ...team, slots: newSlots };
        }
        return team;
      });

      setTeams(newTeams);
      saveToDatabase(newTeams);
    }
  };

  const handleKeyDown = (e, teamId, slotIndex) => {
    if (e.key === 'Enter') {
      handleSaveName(teamId, slotIndex);
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8 font-sans text-gray-800">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Holdtilmelding</h1>
          <p className="text-gray-600">Skriv dit navn på en ledig plads for at tilmelde dig.</p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-10 h-10 text-red-500 animate-spin mb-4" />
            <p className="text-gray-500 text-lg">Forbinder til live-database...</p>
          </div>
        ) : (
          <div className="space-y-8">
            {teams.map((team) => (
              <div key={team.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

                {/* Team Header */}
                <div className="bg-gray-100/50 px-6 py-4 border-b border-gray-200">
                  <div className="flex items-center gap-3">
                    {team.type === 'stafet' ? (
                      <div className="p-2 bg-red-100 text-red-600 rounded-lg">
                        <Activity size={24} />
                      </div>
                    ) : (
                      <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                        <Footprints size={24} />
                      </div>
                    )}
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">{team.name}</h2>
                      <p className="text-sm text-gray-500 font-medium">{team.description}</p>
                    </div>
                  </div>
                </div>

                {/* Slots List */}
                <ul className="divide-y divide-gray-100">
                  {team.slots.map((participant, index) => {
                    const isEditing = editingSlot?.teamId === team.id && editingSlot?.slotIndex === index;
                    const isFilled = participant !== '';
                    const slotName = `Deltager ${index + 1}`;

                    return (
                      <li key={index} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors duration-150">

                        {/* Left Side: Icon & Name/Input */}
                        <div className="flex items-center flex-1 gap-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isFilled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                            <User size={18} />
                          </div>

                          {isEditing ? (
                            <div className="flex-1 max-w-sm">
                              <input
                                type="text"
                                autoFocus
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                onKeyDown={(e) => handleKeyDown(e, team.id, index)}
                                placeholder="Indtast dit fulde navn..."
                                className="w-full px-3 py-2 border border-red-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                              />
                            </div>
                          ) : (
                            <span className={`text-base font-medium ${isFilled ? 'text-gray-900' : 'text-gray-400'}`}>
                              {isFilled ? participant : slotName}
                            </span>
                          )}
                        </div>

                        {/* Right Side: Actions */}
                        <div className="flex items-center gap-2 ml-4">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => handleSaveName(team.id, index)}
                                className="p-2 text-green-600 hover:bg-green-50 rounded-md transition-colors"
                                title="Gem"
                              >
                                <Check size={20} />
                              </button>
                              <button
                                onClick={handleCancelEdit}
                                className="p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 rounded-md transition-colors"
                                title="Annuller"
                              >
                                <X size={20} />
                              </button>
                            </>
                          ) : isFilled ? (
                            <button
                              onClick={() => handleRemoveName(team.id, index)}
                              className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors"
                              title="Fjern tilmelding"
                            >
                              <Trash2 size={18} />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleStartEdit(team.id, index)}
                              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-red-600 hover:border-red-300 transition-all"
                            >
                              <Plus size={16} />
                              Tilmeld
                            </button>
                          )}
                        </div>

                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}

        {/* Footer Info */}
        <div className="mt-8 flex items-center justify-center gap-2 text-sm text-green-600 bg-green-50 py-3 rounded-lg border border-green-100">
          <Check size={16} />
          <p className="font-medium">Live sync er aktiv – Data gemmes automatisk for alle.</p>
        </div>

      </div>
    </div>
  );
}
