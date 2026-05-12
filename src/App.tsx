import React, { useState, useEffect } from 'react';
import { Sparkles, Briefcase, Phone, User as UserIcon, Home, MapPin, ThumbsUp, LogOut, ChevronRight, Globe, ArrowLeft, BarChart3, Star } from 'lucide-react';
import { collection, query, where, onSnapshot, updateDoc, doc, setDoc, getDoc, serverTimestamp, increment, deleteDoc } from 'firebase/firestore';
import { db, auth } from './lib/firebase';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';
import { motion, AnimatePresence } from 'motion/react';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Components ---

function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  return (
    <button 
      onClick={() => setLanguage(language === 'kn' ? 'en' : 'kn')}
      className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-md font-semibold text-xs text-slate-500 hover:text-indigo-600 transition-colors shadow-sm"
    >
      <Globe className="w-4 h-4" />
      {language === 'kn' ? 'English' : 'ಕನ್ನಡ'}
    </button>
  );
}

function PhoneAuthInput({ onBack }: { onBack: () => void }) {
  const { signInWithPhone, verifyOtp, confirmationResult, resetPhoneAuth } = useAuth();
  const { t } = useLanguage();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Add country code if missing
      const formattedNumber = phoneNumber.startsWith('+') ? phoneNumber : `+91${phoneNumber}`;
      await signInWithPhone(formattedNumber);
    } catch (err) {
      alert('Failed to send OTP. Please check the number.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await verifyOtp(otp);
    } catch (err) {
      alert('Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-4">
      <div id="recaptcha-container"></div>
      {!confirmationResult ? (
        <form onSubmit={handleSendOtp} className="flex flex-col gap-4">
          <div className="text-left">
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">{t.enterPhone}</label>
            <input
              type="tel"
              required
              className="minimal-input"
              placeholder="+91 00000 00000"
              value={phoneNumber}
              onChange={e => setPhoneNumber(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all"
          >
            {loading ? '...' : t.sendOtp}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
          <div className="text-left">
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">{t.enterOtp}</label>
            <input
              type="text"
              required
              className="minimal-input"
              placeholder="123456"
              value={otp}
              onChange={e => setOtp(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={resetPhoneAuth}
              className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-lg font-bold hover:bg-slate-200 transition-all"
            >
              {t.back}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all"
            >
              {loading ? '...' : t.verifyOtp}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function RoleSelection({ onSelect }: { onSelect: (role: 'employer' | 'worker') => void }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col md:flex-row gap-6 w-full max-w-4xl p-6">
      <motion.div
        whileHover={{ y: -5 }}
        className="flex-1 high-contrast-card flex flex-col items-start gap-4 p-8"
      >
        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-2">
          <Home className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-bold">{t.iAmEmployer}</h2>
        <p className="text-slate-500 text-sm mb-4 leading-relaxed">{t.employerDescription}</p>
        <button
          onClick={() => onSelect('employer')}
          className="w-full mt-auto py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
        >
          <span>{t.register} / Login</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </motion.div>

      <motion.div
        whileHover={{ y: -5 }}
        className="flex-1 bg-slate-900 border border-slate-800 rounded-2xl p-8 flex flex-col text-white shadow-xl"
      >
        <div className="w-12 h-12 bg-white/10 text-white rounded-xl flex items-center justify-center mb-2">
          <Briefcase className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-bold">{t.iAmWorker}</h2>
        <p className="text-slate-400 text-sm mb-4 leading-relaxed">{t.workerDescription}</p>
        <button
          onClick={() => onSelect('worker')}
          className="w-full mt-auto py-3 bg-white text-slate-900 rounded-lg font-semibold hover:bg-slate-100 transition-colors flex items-center justify-center gap-2"
        >
          <span>{t.register} / Login</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </motion.div>
    </div>
  );
}

function WorkerForm({ onComplete, onBack }: { onComplete: () => void, onBack: () => void }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    name: user?.displayName || '',
    skill: 'cleaning',
    customSkill: '',
    dailyRate: '',
    phoneNumber: user?.phoneNumber || '',
    area: '',
    profilePhoto: user?.photoURL || '',
  });

  // Use useEffect to sync user data if it arrives late (e.g. after phone login)
  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: prev.name || user.displayName || '',
        phoneNumber: prev.phoneNumber || user.phoneNumber || '',
        profilePhoto: prev.profilePhoto || user.photoURL || '',
      }));
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    try {
      await setDoc(doc(db, 'workers', user.uid), {
        userId: user.uid,
        ...formData,
        skill: formData.skill === 'others' ? formData.customSkill : formData.skill,
        dailyRate: Number(formData.dailyRate),
        isAvailable: true,
        likes: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      onComplete();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `workers/${user.uid}`);
    }
  };

  return (
    <div className="w-full max-w-md flex flex-col gap-4 py-10 px-6">
      <button onClick={onBack} className="flex items-center gap-2 text-slate-400 font-bold self-start mb-2">
        <ArrowLeft className="w-4 h-4" />
        {t.back}
      </button>
      <form onSubmit={handleSubmit} className="high-contrast-card flex flex-col gap-4">
        <h2 className="text-2xl font-bold mb-4">{t.register}</h2>
        
        <div className="flex flex-col items-center gap-4 mb-6">
          <div className="w-24 h-24 bg-slate-100 rounded-full overflow-hidden border-2 border-indigo-100 group relative">
            {formData.profilePhoto ? (
              <img src={formData.profilePhoto} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-300">
                <UserIcon className="w-12 h-12" />
              </div>
            )}
          </div>
          <p className="text-xs text-slate-400 font-semibold uppercase">{t.profilePhoto}</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">{t.name}</label>
            <input
              required
              className="minimal-input"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">{t.skill}</label>
            <select
              className="minimal-input appearance-none bg-slate-50"
              value={formData.skill}
              onChange={e => setFormData({ ...formData, skill: e.target.value })}
            >
              <option value="cleaning">{t.cleaning}</option>
              <option value="gardening">{t.gardening}</option>
              <option value="cooking">{t.cooking}</option>
              <option value="others">{t.others}</option>
            </select>
          </div>
          {formData.skill === 'others' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
            >
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">{t.specifySkill}</label>
              <input
                required
                className="minimal-input"
                placeholder={t.specifySkill}
                value={formData.customSkill}
                onChange={e => setFormData({ ...formData, customSkill: e.target.value })}
              />
            </motion.div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">{t.rate}</label>
            <input
              type="number"
              required
              className="minimal-input"
              value={formData.dailyRate}
              onChange={e => setFormData({ ...formData, dailyRate: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">{t.phone}</label>
            <input
              type="tel"
              required
              className="minimal-input"
              placeholder="0000000000"
              value={formData.phoneNumber}
              onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">{t.location}</label>
            <input
              required
              className="minimal-input"
              placeholder="Nallur, Hebbal..."
              value={formData.area}
              onChange={e => setFormData({ ...formData, area: e.target.value })}
            />
          </div>
        </div>
        <button type="submit" className="w-full mt-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors shadow-sm">
          {t.saveProfile}
        </button>
      </form>
    </div>
  );
}

function WorkerDashboard() {
  const { user, logout, deleteAccount } = useAuth();
  const { t } = useLanguage();
  const [profile, setProfile] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const unsubProfile = onSnapshot(doc(db, 'workers', user.uid), (doc) => {
      setProfile(doc.data());
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `workers/${user.uid}`);
    });

    const q = query(
      collection(db, 'bookings'),
      where('workerId', '==', user.uid)
    );

    const unsubBookings = onSnapshot(q, (snapshot) => {
      setBookings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubProfile();
      unsubBookings();
    };
  }, [user]);

  const handleDeleteAccount = async () => {
    if (!user) return;
    if (window.confirm(t.deleteConfirm)) {
      try {
        // Try deleting from both collections since a user can be both
        await deleteDoc(doc(db, 'workers', user.uid));
        await deleteDoc(doc(db, 'employers', user.uid));
        await deleteAccount();
      } catch (err) {
        console.error("Error during account deletion:", err);
        alert("Failed to delete account documents. You might need to re-login for security.");
      }
    }
  };

  const toggleAvailability = async () => {
    if (!user || !profile) return;
    try {
      await updateDoc(doc(db, 'workers', user.uid), {
        isAvailable: !profile.isAvailable,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `workers/${user.uid}`);
    }
  };

  const handleMarkCompleted = async (bookingId: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: 'completed',
        updatedAt: serverTimestamp()
      });
      await updateDoc(doc(db, 'workers', user.uid), {
        isAvailable: true
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
    }
  };

  const openGoogleMaps = (location: string) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
    window.open(url, '_blank');
  };

  const activeBookings = bookings.filter(b => b.status === 'active');
  const completedBookings = bookings.filter(b => b.status === 'completed');

  if (!profile) return <WorkerForm onComplete={() => {}} onBack={() => {}} />;

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl p-6">
      <div className="flex justify-between items-center w-full">
        <h2 className="text-xl font-bold text-slate-400 uppercase tracking-widest">{t.iAmWorker}</h2>
        <div className="flex items-center gap-4">
          <button onClick={handleDeleteAccount} className="text-rose-400 hover:text-rose-600 font-bold transition-colors text-xs uppercase">
            {t.deleteAccount}
          </button>
          <button onClick={logout} className="flex items-center gap-2 font-bold text-rose-500 hover:text-rose-600 transition-colors text-sm">
            <LogOut className="w-4 h-4" />
            {t.logout}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-1 high-contrast-card flex flex-col">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-16 h-16 bg-indigo-50 rounded-2xl overflow-hidden border border-indigo-100 flex items-center justify-center">
              {profile.profilePhoto ? (
                <img src={profile.profilePhoto} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <UserIcon className="w-10 h-10 text-indigo-600" />
              )}
            </div>
            <div>
              <h2 className="text-2xl font-bold">{profile.name}</h2>
              <p className="font-semibold text-slate-400 text-sm uppercase tracking-wider">{t[profile.skill as keyof typeof t] || profile.skill}</p>
            </div>
          </div>
          
          <div className="flex flex-col gap-4 mt-auto">
            <h3 className="font-semibold text-xs text-slate-400 uppercase tracking-widest">{t.availabilityStatus}</h3>
            <button
              onClick={toggleAvailability}
              className={`w-full py-8 px-4 rounded-2xl border flex flex-col items-center justify-center gap-3 transition-all ${
                profile.isAvailable 
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-900 shadow-sm' 
                  : 'bg-rose-50 border-rose-100 text-rose-900 shadow-sm'
              }`}
            >
              <div className={`w-3 h-3 rounded-full ${profile.isAvailable ? 'bg-emerald-500' : 'bg-rose-500'} animate-pulse`} />
              <span className="text-xl font-bold">
                {profile.isAvailable ? t.availableToday : t.busyToday}
              </span>
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="high-contrast-card flex flex-col justify-between p-8 border-2 border-slate-100">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">{t.rating}</span>
              <p className="text-6xl font-black text-slate-900 leading-tight">
                {profile.likes || 0}
              </p>
            </div>
            <ThumbsUp className="w-8 h-8 text-indigo-600 self-end opacity-20" />
          </div>

          <div className="high-contrast-card flex flex-col items-center justify-center p-8 border-2 border-slate-100 text-center gap-2">
            <Star className="w-10 h-10 text-yellow-400 fill-yellow-400 mb-2" />
            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">{t.completed}</span>
            <p className="text-5xl font-black text-slate-900 leading-none">{completedBookings.length}</p>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{t.jobsFinished}</p>
          </div>

          <div className="md:col-span-2 high-contrast-card">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold">{t.stats}</h3>
              <div className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-[10px] font-bold uppercase">
                {t.activeWork}: {activeBookings.length}
              </div>
            </div>
            <div className="space-y-4">
              {bookings.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map((job, i) => (
                <div key={i} className="flex flex-col md:flex-row justify-between md:items-center p-4 bg-slate-50 rounded-xl border border-slate-100 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center font-bold text-sm text-indigo-600">
                      {job.employerName?.[0] || 'E'}
                    </div>
                    <div>
                      <p className="font-bold text-sm">{job.employerName}</p>
                      <div className="flex items-center gap-1 text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                        <MapPin className="w-3 h-3" />
                        {job.employerArea}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {job.status === 'active' && (
                      <button
                        onClick={() => handleMarkCompleted(job.id)}
                        className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-emerald-700 transition-colors uppercase"
                      >
                        {t.markCompleted}
                      </button>
                    )}
                    <button 
                      onClick={() => openGoogleMaps(job.employerArea)}
                      className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                      {t.getMapLocation}
                    </button>
                    <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded border ${
                      job.status === 'completed' ? 'bg-slate-100 text-slate-400 border-slate-200' : 'bg-indigo-100 text-indigo-600 border-indigo-200'
                    }`}>
                      {job.status === 'completed' ? t.completed : t.ongoing}
                    </span>
                  </div>
                </div>
              ))}
              {bookings.length === 0 && (
                <p className="text-center py-10 text-slate-400 font-bold uppercase text-xs tracking-widest">No bookings yet</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmployerForm({ onComplete }: { onComplete: () => void }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    name: user?.displayName || '',
    phoneNumber: user?.phoneNumber || '',
    area: '',
  });

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: prev.name || user.displayName || '',
        phoneNumber: prev.phoneNumber || user.phoneNumber || '',
      }));
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    try {
      await setDoc(doc(db, 'employers', user.uid), {
        userId: user.uid,
        ...formData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      onComplete();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `employers/${user.uid}`);
    }
  };

  return (
    <div className="w-full max-w-md flex flex-col gap-4 py-10 px-6">
      <form onSubmit={handleSubmit} className="high-contrast-card flex flex-col gap-4">
        <h2 className="text-2xl font-bold mb-4">{t.register} (Employer)</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">{t.name}</label>
            <input
              required
              className="minimal-input"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">{t.phone}</label>
            <input
              type="tel"
              required
              className="minimal-input"
              placeholder="0000000000"
              value={formData.phoneNumber}
              onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">{t.location}</label>
            <input
              required
              className="minimal-input"
              placeholder="Nallur, Hebbal..."
              value={formData.area}
              onChange={e => setFormData({ ...formData, area: e.target.value })}
            />
          </div>
        </div>
        <button type="submit" className="w-full mt-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors shadow-sm">
          {t.saveProfile}
        </button>
      </form>
    </div>
  );
}

function EmployerDashboard() {
  const { user, deleteAccount, logout } = useAuth();
  const { t } = useLanguage();
  const [workers, setWorkers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [profile, setProfile] = useState<any>(null);
  const [myBookings, setMyBookings] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const unsubProfile = onSnapshot(doc(db, 'employers', user.uid), (doc) => {
      setProfile(doc.data());
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `employers/${user.uid}`);
    });

    const q = query(
      collection(db, 'bookings'),
      where('employerId', '==', user.uid)
    );

    const unsubBookings = onSnapshot(q, (snapshot) => {
      setMyBookings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubProfile();
      unsubBookings();
    };
  }, [user]);

  const handleDeleteAccount = async () => {
    if (!user) return;
    if (window.confirm(t.deleteConfirm)) {
      try {
        await deleteDoc(doc(db, 'workers', user.uid));
        await deleteDoc(doc(db, 'employers', user.uid));
        await deleteAccount();
      } catch (err) {
        console.error("Error during account deletion:", err);
        alert("Failed to delete account. You might need to re-login.");
      }
    }
  };

  useEffect(() => {
    const q = query(
      collection(db, 'workers')
    );

    return onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setWorkers(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'workers');
    });
  }, []);

  const handleBook = async (workerId: string, workerName: string) => {
    if (!user || !profile) return;
    try {
      const bookingId = `${user.uid}_${workerId}_${Date.now()}`;
      await setDoc(doc(db, 'bookings', bookingId), {
        workerId,
        employerId: user.uid,
        employerName: profile.name,
        employerArea: profile.area,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'workers', workerId), {
        isAvailable: false
      });
      alert(t.bookingConfirmed + " with " + workerName);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'bookings');
    }
  };

  const handleLike = async (id: string | any) => {
    try {
      await updateDoc(doc(db, 'workers', id), {
        likes: increment(1)
      });
    } catch (error) {
       handleFirestoreError(error, OperationType.UPDATE, `workers/${id}`);
    }
  };

  const filteredWorkers = workers.filter(w => 
    w.area.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (t[w.skill as keyof typeof t] || w.skill).toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!profile) return <EmployerForm onComplete={() => {}} />;

  return (
    <div className="flex flex-col gap-8 w-full max-w-6xl px-6 py-10">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-slate-200 pb-8">
        <div>
          <span className="text-indigo-600 font-semibold uppercase tracking-widest text-xs mb-2 block">{t.subtitle}</span>
          <h2 className="text-4xl font-bold text-slate-900 tracking-tight">{t.availableNow}</h2>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <div className="flex items-center gap-4 mr-4">
             <button onClick={handleDeleteAccount} className="text-[10px] font-bold text-rose-400 hover:text-rose-600 uppercase tracking-widest transition-colors">
               {t.deleteAccount}
             </button>
          </div>
          <div className="relative w-full md:w-64">
            <input 
              type="text"
              placeholder={t.location + "..."}
              className="minimal-input pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <MapPin className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
          </div>
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm whitespace-nowrap self-stretch md:self-auto">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Live Updates</span>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="flex justify-center p-20">
          <div className="flex flex-col items-center gap-4">
             <div className="w-10 h-10 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
             <p className="font-semibold text-slate-400 text-sm uppercase tracking-widest">{t.searchingWorkers}</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-12">
          {/* My Active Bookings Section */}
          {myBookings.some(b => b.status === 'active') && (
            <section className="flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-6 bg-indigo-600 rounded-full" />
                <h3 className="text-xl font-bold uppercase tracking-tight">{t.myBookings}</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myBookings.filter(b => b.status === 'active').map(booking => {
                  const worker = workers.find(w => w.id === booking.workerId);
                  return (
                    <div key={booking.id} className="high-contrast-card border-indigo-100 bg-indigo-50/30 flex flex-col gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-xl border border-indigo-100 flex items-center justify-center font-bold text-indigo-600">
                           {worker?.name?.[0] || 'W'}
                        </div>
                        <div>
                          <p className="font-bold">{worker?.name || t.workerName}</p>
                          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">
                            {worker ? (t[worker.skill as keyof typeof t] || worker.skill) : '...'}
                          </p>
                        </div>
                      </div>
                      <div className="flex justify-between items-center mt-2 border-t border-indigo-100/50 pt-4">
                        <span className="text-[10px] bg-indigo-100 text-indigo-600 px-2 py-1 rounded font-bold uppercase">{t.booked}</span>
                        {worker?.phoneNumber && (
                          <a href={`tel:${worker.phoneNumber}`} className="text-indigo-600 font-bold text-xs flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5" />
                            {t.call}
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Search/Browse Workers Section */}
          <section className="flex flex-col gap-6">
            <div className="flex items-center gap-3">
               <div className="w-1.5 h-6 bg-slate-200 rounded-full" />
               <h3 className="text-xl font-bold uppercase tracking-tight">{t.availableNow}</h3>
            </div>
            {filteredWorkers.length === 0 ? (
              <div className="high-contrast-card flex flex-col items-center gap-6 py-32 border-dashed">
                <Sparkles className="w-16 h-16 text-slate-200" />
                <div className="text-center">
                  <p className="text-xl font-bold text-slate-400 mb-2">{t.noWorkersFound}</p>
                  <p className="text-sm text-slate-300">Try searching for a different area or skill.</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <AnimatePresence>
                  {filteredWorkers.map((worker) => (
              <motion.div
                key={worker.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="high-contrast-card group hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-50 rounded-xl overflow-hidden border border-indigo-100 flex items-center justify-center">
                       {worker.profilePhoto ? (
                         <img src={worker.profilePhoto} alt={worker.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                       ) : (
                         <UserIcon className="w-6 h-6 text-indigo-400" />
                       )}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-1">{worker.name}</h3>
                      <div className="flex items-center gap-1.5 text-slate-400 text-sm font-medium">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{worker.area}</span>
                      </div>
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 px-3 py-1 rounded-md text-sm font-bold text-slate-700">
                    ₹{worker.dailyRate}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-8">
                  <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border border-indigo-100/50">
                    {t[worker.skill as keyof typeof t] || worker.skill}
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex gap-2">
                    <a
                      href={`tel:${worker.phoneNumber}`}
                      className="flex-1 bg-white border border-indigo-600 text-indigo-600 rounded-lg py-2.5 font-semibold hover:bg-indigo-50 transition-colors flex items-center justify-center gap-2 shadow-sm text-sm"
                    >
                      < Phone className="w-4 h-4" />
                      <span>{t.call}</span>
                    </a>
                    <button
                      onClick={() => handleLike(worker.id)}
                      className="aspect-square bg-white border border-slate-200 rounded-lg flex flex-col items-center justify-center px-3 hover:bg-slate-50 transition-colors group/like"
                    >
                      <ThumbsUp className="w-4 h-4 text-slate-400 group-hover/like:text-indigo-600 transition-colors" />
                      <span className="text-[10px] font-bold text-slate-500 mt-1">{worker.likes || 0}</span>
                    </button>
                  </div>
                  <button
                    onClick={() => worker.isAvailable && handleBook(worker.id, worker.name)}
                    disabled={!worker.isAvailable}
                    className={`w-full rounded-lg py-2.5 font-bold transition-colors shadow-md text-sm uppercase tracking-wider ${
                      worker.isAvailable 
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700' 
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none border border-slate-200'
                    }`}
                  >
                    {worker.isAvailable ? t.bookNow : t.booked}
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        )}
      </section>
    </div>
    )}
    </div>
  );
}

// --- Main App ---

export default function App() {
  const { user, loading, signIn, logout } = useAuth();
  const { t } = useLanguage();
  const [role, setRole] = useState<'employer' | 'worker' | null>(null);
  const [discoveringRole, setDiscoveringRole] = useState(false);

  useEffect(() => {
    async function discoverRole() {
      // Only auto-discover if role is not already explicitly set by user choice
      if (!user || role) return;
      
      setDiscoveringRole(true);
      try {
        const workerDoc = await getDoc(doc(db, 'workers', user.uid));
        if (workerDoc.exists()) {
          setRole('worker');
        } else {
          const employerDoc = await getDoc(doc(db, 'employers', user.uid));
          if (employerDoc.exists()) {
            setRole('employer');
          }
        }
      } catch (err) {
        console.error("Role discovery error:", err);
      } finally {
        setDiscoveringRole(false);
      }
    }
    discoverRole();
  }, [user, role]);

  if (loading || discoveringRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-8 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    setRole(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center font-sans">
      <nav className="w-full bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-6 flex justify-between items-center w-full">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2 cursor-pointer" onClick={() => setRole(null)}>
            <div className="bg-indigo-600 w-8 h-8 flex items-center justify-center rounded text-white font-black">
               M
            </div>
            {t.title}
          </h1>
          <div className="flex items-center gap-4">
             {user && (
               <button onClick={handleLogout} className="text-xs font-semibold text-slate-400 hover:text-slate-600 uppercase tracking-widest px-4 py-2 border border-slate-200 rounded-md transition-all bg-white">
                 {t.logout}
               </button>
             )}
             <LanguageToggle />
          </div>
        </div>
      </nav>

      <main className="flex-1 w-full max-w-6xl mx-auto flex flex-col items-center">
        {!user && !role ? (
          /* Initial Role Selection - NO LOGIN REQUIRED YET */
          <div className="flex flex-col items-center gap-8 py-20 px-6">
             <div className="text-center mb-8">
                <span className="text-indigo-600 font-semibold uppercase tracking-widest text-xs mb-2 block">{t.platformName}</span>
                <h2 className="text-4xl md:text-6xl font-bold text-slate-900 tracking-tight max-w-2xl px-4 leading-tight">
                  {t.heroTitle}
                </h2>
                <p className="text-slate-500 text-lg mt-6 font-medium">
                  {t.heroSubtitle}
                </p>
             </div>
             <RoleSelection onSelect={setRole} />
          </div>
        ) : !user ? (
          /* Login Screen for specific role */
          <div className="flex flex-col items-center gap-8 text-center px-6 py-20">
            <div className="high-contrast-card max-w-sm w-full flex flex-col items-center gap-8 py-12 px-10">
              <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center">
                 {role === 'worker' ? <Briefcase className="w-10 h-10" /> : <Home className="w-10 h-10" />}
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl font-bold leading-tight">
                  {role === 'worker' ? t.iAmWorker : t.iAmEmployer}
                </h2>
                <p className="text-slate-500 font-medium text-sm">
                  Choose a method to login or register
                </p>
              </div>
              
              <div className="w-full flex flex-col gap-3">
                <button
                  onClick={signIn}
                  className="w-full py-4 bg-white border border-slate-200 text-slate-700 rounded-lg font-bold shadow-sm hover:bg-slate-50 transition-all flex items-center justify-center gap-3"
                >
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
                  {t.loginWithGoogle}
                </button>
                
                <div className="relative flex items-center py-2">
                  <div className="flex-grow border-t border-slate-200"></div>
                  <span className="flex-shrink mx-4 text-slate-400 text-[10px] font-bold uppercase tracking-widest">or</span>
                  <div className="flex-grow border-t border-slate-200"></div>
                </div>

                <PhoneAuthInput onBack={() => {}} />
              </div>
            </div>
            <button onClick={() => setRole(null)} className="flex items-center gap-2 text-slate-400 font-bold text-sm uppercase tracking-widest">
              <ArrowLeft className="w-4 h-4" />
              {t.back}
            </button>
          </div>
        ) : role === 'worker' ? (
          <WorkerDashboard />
        ) : (
          <EmployerDashboard />
        )}
      </main>

      <footer className="w-full bg-white border-t border-slate-200 px-6 md:px-20 py-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-semibold text-slate-400 uppercase tracking-widest">
        <div className="flex gap-8">
          <span>&copy; 2026 Mane-Kelsa</span>
          <button onClick={() => alert(t.privacyText)} className="hover:text-indigo-600 transition-colors uppercase">Privacy</button>
          <button onClick={() => alert(t.termsText)} className="hover:text-indigo-600 transition-colors uppercase">Terms</button>
        </div>
      </footer>
    </div>
  );
}
