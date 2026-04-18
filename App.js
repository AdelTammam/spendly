import 'react-native-url-polyfill/auto';
import { registerRootComponent } from 'expo';
import React, { useState, useReducer, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  Modal, TextInput, StyleSheet, StatusBar,
  SafeAreaView, ActivityIndicator, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// ─── SUPABASE CLIENT ──────────────────────────────────
const supabaseUrl  = process.env.EXPO_PUBLIC_SUPABASE_URL  ?? '';
const supabaseKey  = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
const supabase     = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage:            AsyncStorage,
    autoRefreshToken:   true,
    persistSession:     true,
    detectSessionInUrl: false,
  },
});

// ─── THEMES ───────────────────────────────────────────
const DARK = {
  BG:     '#0a0d14',
  SURF:   '#111622',
  SURF2:  '#1a2035',
  BORDER: 'rgba(255,255,255,0.09)',
  TEXT:   '#e8eaf0',
  MUTED:  '#6b7a99',
  ACCENT: '#00e5a0',
  TOGGLE: '☀️',
  STATUS: 'light-content',
};
const LIGHT = {
  BG:     '#f0f4f8',
  SURF:   '#ffffff',
  SURF2:  '#e8eef5',
  BORDER: 'rgba(0,0,0,0.10)',
  TEXT:   '#1a2035',
  MUTED:  '#5a6a85',
  ACCENT: '#007a55',
  TOGGLE: '🌙',
  STATUS: 'dark-content',
};

const INC  = '#34d399';
const EXP  = '#f87171';
const WARN = '#fbbf24';
const CAT_COLORS = {
  salary:'#34d399', freelance:'#60a5fa', invest:'#a78bfa',
  gift:'#f472b6',   other_in:'#fbbf24',  food:'#f87171',
  transport:'#fb923c', housing:'#facc15', health:'#4ade80',
  shopping:'#38bdf8',  fun:'#c084fc',    edu:'#e879f9',
  utils:'#94a3b8',  other_ex:'#6b7280',
};

// ─── CATEGORIES ───────────────────────────────────────
const CATS_IN = [
  { id:'salary',    label:'Salary'    },
  { id:'freelance', label:'Freelance' },
  { id:'invest',    label:'Invest'    },
  { id:'gift',      label:'Gift'      },
  { id:'other_in',  label:'Other'     },
];
const CATS_EX = [
  { id:'food',      label:'Food'      },
  { id:'transport', label:'Transport' },
  { id:'housing',   label:'Housing'   },
  { id:'health',    label:'Health'    },
  { id:'shopping',  label:'Shopping'  },
  { id:'fun',       label:'Fun'       },
  { id:'edu',       label:'Education' },
  { id:'utils',     label:'Utilities' },
  { id:'other_ex',  label:'Other'     },
];

const getCat = (id) => [...CATS_IN, ...CATS_EX].find(c => c.id === id) || { label:'Other' };
const fmt    = (n)  => '$' + Math.abs(parseFloat(n) || 0).toFixed(2);
const today  = ()   => new Date().toISOString().split('T')[0];
const curMon = ()   => new Date().getMonth();

// ─── INITIAL DATA ─────────────────────────────────────
const INIT_TX = [
  { id:1, type:'income',  category:'salary',    description:'Monthly Salary',    amount:3500,  date:'2026-03-01' },
  { id:2, type:'expense', category:'housing',   description:'Rent Payment',      amount:1200,  date:'2026-03-01' },
  { id:3, type:'expense', category:'food',      description:'Grocery Run',       amount:87.50, date:'2026-03-02' },
  { id:4, type:'income',  category:'freelance', description:'Design Project',    amount:450,   date:'2026-03-03' },
  { id:5, type:'expense', category:'transport', description:'Bus Pass',          amount:65,    date:'2026-03-03' },
  { id:6, type:'expense', category:'fun',       description:'Netflix & Spotify', amount:28,    date:'2026-03-04' },
];
const INIT_BUD = [
  { id:1, category:'food',      limit:400 },
  { id:2, category:'transport', limit:150 },
  { id:3, category:'fun',       limit:100 },
];

// ─── REDUCER ──────────────────────────────────────────
function reducer(state, action) {
  switch (action.type) {
    case 'ADD_TX':  return { ...state, nextId: state.nextId+1, tx:  [{ ...action.p, id:state.nextId }, ...state.tx] };
    case 'DEL_TX':  return { ...state, tx:  state.tx.filter(t => t.id !== action.id) };
    case 'ADD_BUD': return { ...state, nextId: state.nextId+1, bud: [...state.bud.filter(b => b.category !== action.p.category), { ...action.p, id:state.nextId }] };
    case 'DEL_BUD': return { ...state, bud: state.bud.filter(b => b.id !== action.id) };
    default: return state;
  }
}

// ═══════════════════════════════════════════════════════
//  AUTH SCREENS
// ═══════════════════════════════════════════════════════

// ─── LOADING SCREEN ───────────────────────────────────
function LoadingScreen() {
  return (
    <View style={auth.loadContainer}>
      <Text style={auth.loadLogo}>💸</Text>
      <Text style={auth.loadTitle}>Spendly</Text>
      <ActivityIndicator size="large" color="#00e5a0" style={{ marginTop: 24 }} />
      <Text style={auth.loadMsg}>Restoring your session...</Text>
    </View>
  );
}

// ─── SIGN IN SCREEN ───────────────────────────────────
function SignInScreen({ onSwitch }) {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  const parseError = (msg) => {
    const m = msg?.toLowerCase() ?? '';
    if (m.includes('invalid') || m.includes('wrong'))  return 'Incorrect email or password.';
    if (m.includes('not confirmed'))                    return 'Please confirm your email first.';
    if (m.includes('network') || m.includes('fetch'))  return 'Network error. Check your connection.';
    return msg ?? 'Sign-in failed. Please try again.';
  };

  const handleSignIn = async () => {
    if (!email || !password) { setError('Please fill in all fields.'); return; }
    setLoading(true); setError('');
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (e) {
      setError(parseError(e.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={auth.container}>
      <Text style={auth.logo}>💸</Text>
      <Text style={auth.title}>Welcome Back</Text>
      <Text style={auth.subtitle}>Sign in to Spendly</Text>

      {error ? <View style={auth.errorBox}><Text style={auth.errorTxt}>⚠️  {error}</Text></View> : null}

      <Text style={auth.label}>EMAIL</Text>
      <TextInput style={auth.input} placeholder="you@example.com" placeholderTextColor="#475569"
        keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />

      <Text style={auth.label}>PASSWORD</Text>
      <TextInput style={auth.input} placeholder="Your password" placeholderTextColor="#475569"
        secureTextEntry value={password} onChangeText={setPassword} />

      <TouchableOpacity style={[auth.btn, loading && { opacity:0.6 }]} onPress={handleSignIn} disabled={loading}>
        {loading ? <ActivityIndicator color="#0a0d14" /> : <Text style={auth.btnTxt}>Sign In</Text>}
      </TouchableOpacity>

      <TouchableOpacity style={auth.link} onPress={onSwitch}>
        <Text style={auth.linkTxt}>Don't have an account? <Text style={auth.linkAccent}>Sign Up</Text></Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── SIGN UP SCREEN ───────────────────────────────────
function SignUpScreen({ onSwitch }) {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [success,  setSuccess]  = useState(false);

  const handleSignUp = async () => {
    if (!email || !password || !confirm) { setError('Please fill in all fields.'); return; }
    if (password.length < 8)             { setError('Password must be at least 8 characters.'); return; }
    if (password !== confirm)            { setError("Passwords don't match."); return; }
    setLoading(true); setError('');
    try {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      setSuccess(true);
    } catch (e) {
      setError(e.message ?? 'Sign-up failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <View style={auth.container}>
        <Text style={auth.logo}>✅</Text>
        <Text style={auth.title}>Account Created!</Text>
        <Text style={auth.subtitle}>Check your email to confirm your account, then sign in.</Text>
        <TouchableOpacity style={auth.btn} onPress={onSwitch}>
          <Text style={auth.btnTxt}>Go to Sign In</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={auth.container}>
      <Text style={auth.logo}>💸</Text>
      <Text style={auth.title}>Create Account</Text>
      <Text style={auth.subtitle}>Join Spendly for free</Text>

      {error ? <View style={auth.errorBox}><Text style={auth.errorTxt}>⚠️  {error}</Text></View> : null}

      <Text style={auth.label}>EMAIL</Text>
      <TextInput style={auth.input} placeholder="you@example.com" placeholderTextColor="#475569"
        keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />

      <Text style={auth.label}>PASSWORD</Text>
      <TextInput style={auth.input} placeholder="Min 8 characters" placeholderTextColor="#475569"
        secureTextEntry value={password} onChangeText={setPassword} />

      <Text style={auth.label}>CONFIRM PASSWORD</Text>
      <TextInput style={auth.input} placeholder="Re-enter password" placeholderTextColor="#475569"
        secureTextEntry value={confirm} onChangeText={setConfirm} />

      <TouchableOpacity style={[auth.btn, loading && { opacity:0.6 }]} onPress={handleSignUp} disabled={loading}>
        {loading ? <ActivityIndicator color="#0a0d14" /> : <Text style={auth.btnTxt}>Create Account</Text>}
      </TouchableOpacity>

      <TouchableOpacity style={auth.link} onPress={onSwitch}>
        <Text style={auth.linkTxt}>Already have an account? <Text style={auth.linkAccent}>Sign In</Text></Text>
      </TouchableOpacity>
    </View>
  );
}

const auth = StyleSheet.create({
  loadContainer: { flex:1, backgroundColor:'#0a0d14', alignItems:'center', justifyContent:'center', gap:12 },
  loadLogo:      { fontSize:48 },
  loadTitle:     { fontSize:26, fontWeight:'700', color:'#e8eaf0' },
  loadMsg:       { fontSize:13, color:'#6b7a99', marginTop:8 },
  container:     { flex:1, backgroundColor:'#0a0d14', padding:24, justifyContent:'center' },
  logo:          { fontSize:48, textAlign:'center', marginBottom:12 },
  title:         { fontSize:28, fontWeight:'700', color:'#e8eaf0', textAlign:'center', marginBottom:6 },
  subtitle:      { fontSize:14, color:'#6b7a99', textAlign:'center', marginBottom:28 },
  errorBox:      { backgroundColor:'rgba(248,113,113,0.12)', borderWidth:1, borderColor:'#f87171', borderRadius:10, padding:12, marginBottom:14 },
  errorTxt:      { fontSize:13, color:'#fca5a5' },
  label:         { fontSize:11, fontWeight:'700', letterSpacing:1, color:'#6b7a99', marginBottom:6, marginTop:14 },
  input:         { backgroundColor:'#111622', borderWidth:1, borderColor:'rgba(255,255,255,0.09)', borderRadius:12, padding:14, fontSize:15, color:'#e8eaf0' },
  btn:           { backgroundColor:'#00e5a0', borderRadius:12, padding:15, alignItems:'center', marginTop:20, minHeight:52 },
  btnTxt:        { fontWeight:'700', fontSize:15, color:'#0a0d14' },
  link:          { alignItems:'center', marginTop:20 },
  linkTxt:       { fontSize:14, color:'#6b7a99' },
  linkAccent:    { color:'#00e5a0', fontWeight:'600' },
});

// ═══════════════════════════════════════════════════════
//  SHARED HEADER (with sign out)
// ═══════════════════════════════════════════════════════
function Header({ T, title, onToggle, onSignOut }) {
  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: onSignOut },
    ]);
  };

  return (
    <View style={[sh.header, { borderBottomColor: T.BORDER }]}>
      <View>
        <Text style={[sh.appName, { color: T.ACCENT }]}>SPENDLY</Text>
        <Text style={[sh.pageTitle, { color: T.TEXT }]}>{title}</Text>
      </View>
      <View style={{ flexDirection:'row', gap:8, alignItems:'center' }}>
        <TouchableOpacity onPress={onToggle}
          style={[sh.iconBtn, { backgroundColor: T.SURF2, borderColor: T.BORDER }]}>
          <Text style={{ fontSize:18 }}>{T.TOGGLE}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSignOut}
          style={[sh.iconBtn, { backgroundColor:'rgba(248,113,113,0.12)', borderColor:'rgba(248,113,113,0.3)' }]}>
          <Text style={{ fontSize:13, color:'#f87171', fontWeight:'700' }}>Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const sh = StyleSheet.create({
  header:    { flexDirection:'row', justifyContent:'space-between', alignItems:'center', paddingHorizontal:16, paddingTop:16, paddingBottom:12, borderBottomWidth:1 },
  appName:   { fontSize:11, fontWeight:'700', letterSpacing:3 },
  pageTitle: { fontSize:22, fontWeight:'700', marginTop:2 },
  iconBtn:   { width:40, height:40, borderRadius:11, alignItems:'center', justifyContent:'center', borderWidth:1 },
});

// ═══════════════════════════════════════════════════════
//  ADD TRANSACTION MODAL
// ═══════════════════════════════════════════════════════
function AddTxModal({ visible, onClose, onAdd, T }) {
  const [type, setType] = useState('expense');
  const [cat,  setCat]  = useState('');
  const [desc, setDesc] = useState('');
  const [amt,  setAmt]  = useState('');

  const cats  = type === 'income' ? CATS_IN : CATS_EX;
  const reset = () => { setType('expense'); setCat(''); setDesc(''); setAmt(''); };
  const submit = () => {
    if (!desc.trim() || !amt || !cat) return;
    onAdd({ type, category:cat, description:desc.trim(), amount:parseFloat(amt), date:today() });
    reset(); onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => { reset(); onClose(); }}>
      <View style={{ flex:1, justifyContent:'flex-end', backgroundColor:'rgba(0,0,0,0.65)' }}>
        <View style={[mst.sheet, { backgroundColor: T.SURF }]}>
          <View style={[mst.handle, { backgroundColor: T.SURF2 }]} />
          <Text style={[mst.title, { color: T.TEXT }]}>Add Transaction</Text>

          <View style={mst.toggleRow}>
            {['income','expense'].map(t => (
              <TouchableOpacity key={t} onPress={() => { setType(t); setCat(''); }}
                style={[mst.toggleBtn, { borderColor: T.BORDER, backgroundColor: T.SURF2 },
                  type===t && t==='income'  && { borderColor:INC, backgroundColor:'rgba(52,211,153,0.15)' },
                  type===t && t==='expense' && { borderColor:EXP, backgroundColor:'rgba(248,113,113,0.15)' },
                ]}>
                <Text style={[mst.toggleTxt, { color: T.MUTED },
                  type===t && { color: t==='income'?INC:EXP, fontWeight:'700' }]}>
                  {t === 'income' ? 'Income' : 'Expense'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[mst.label, { color: T.MUTED }]}>CATEGORY</Text>
          <View style={mst.catGrid}>
            {cats.map(c => (
              <TouchableOpacity key={c.id} onPress={() => setCat(c.id)}
                style={[mst.catBtn, { borderColor: T.BORDER, backgroundColor: T.SURF2 },
                  cat===c.id && { borderColor: T.ACCENT }]}>
                <Text style={[mst.catTxt, { color: cat===c.id ? T.ACCENT : T.MUTED }]}>{c.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[mst.label, { color: T.MUTED }]}>DESCRIPTION</Text>
          <TextInput style={[mst.input, { backgroundColor: T.SURF2, borderColor: T.BORDER, color: T.TEXT }]}
            placeholder="e.g. Grocery Run" placeholderTextColor={T.MUTED} value={desc} onChangeText={setDesc} />

          <Text style={[mst.label, { color: T.MUTED }]}>AMOUNT ($)</Text>
          <TextInput style={[mst.input, { backgroundColor: T.SURF2, borderColor: T.BORDER, color: T.TEXT }]}
            placeholder="0.00" placeholderTextColor={T.MUTED} value={amt} onChangeText={setAmt} keyboardType="decimal-pad" />

          <TouchableOpacity style={[mst.submitBtn, { backgroundColor: T.ACCENT }, (!desc||!amt||!cat) && { opacity:0.4 }]} onPress={submit}>
            <Text style={[mst.submitTxt, { color: T.BG }]}>Add Transaction</Text>
          </TouchableOpacity>
          <TouchableOpacity style={mst.cancelBtn} onPress={() => { reset(); onClose(); }}>
            <Text style={[mst.cancelTxt, { color: T.MUTED }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const mst = StyleSheet.create({
  sheet:     { borderTopLeftRadius:22, borderTopRightRadius:22, padding:20, paddingBottom:40, maxHeight:'90%' },
  handle:    { width:36, height:4, borderRadius:100, alignSelf:'center', marginBottom:16 },
  title:     { fontSize:20, fontWeight:'700', marginBottom:16 },
  label:     { fontSize:10, fontWeight:'700', letterSpacing:1.5, marginBottom:8, marginTop:14 },
  toggleRow: { flexDirection:'row', gap:8, marginBottom:4 },
  toggleBtn: { flex:1, padding:12, borderRadius:12, borderWidth:1, alignItems:'center' },
  toggleTxt: { fontSize:14, fontWeight:'500' },
  catGrid:   { flexDirection:'row', flexWrap:'wrap', gap:8 },
  catBtn:    { paddingHorizontal:12, paddingVertical:9, borderRadius:9, borderWidth:1 },
  catTxt:    { fontSize:12 },
  input:     { borderWidth:1, borderRadius:11, padding:13, fontSize:15, marginBottom:4 },
  submitBtn: { borderRadius:12, padding:15, alignItems:'center', marginTop:16 },
  submitTxt: { fontWeight:'700', fontSize:15 },
  cancelBtn: { padding:14, alignItems:'center', marginTop:4 },
  cancelTxt: { fontSize:14 },
});

// ═══════════════════════════════════════════════════════
//  APP SCREENS
// ═══════════════════════════════════════════════════════

function HomeScreen({ state, dispatch, T, onToggle, onSignOut }) {
  const [modal, setModal] = useState(false);
  const totalInc = state.tx.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const totalExp = state.tx.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const bal      = totalInc - totalExp;

  return (
    <View style={{ flex:1, backgroundColor: T.BG }}>
      <Header T={T} title="Your Finances" onToggle={onToggle} onSignOut={onSignOut} />
      <ScrollView contentContainerStyle={{ paddingBottom:30 }}>

        <View style={[g.card, { backgroundColor: T.SURF, borderColor: T.BORDER }]}>
          <Text style={[g.cardLabel, { color: T.MUTED }]}>NET BALANCE</Text>
          <Text style={[g.bigBal, { color: bal>=0 ? T.ACCENT : EXP }]}>{bal>=0?'+':'-'}{fmt(bal)}</Text>
          <View style={{ flexDirection:'row', gap:10 }}>
            <View style={[g.miniCard, { flex:1, backgroundColor: T.SURF2, borderColor: T.BORDER }]}>
              <Text style={[g.miniLabel, { color: T.MUTED }]}>Income</Text>
              <Text style={[g.miniVal, { color: INC }]}>{fmt(totalInc)}</Text>
            </View>
            <View style={[g.miniCard, { flex:1, backgroundColor: T.SURF2, borderColor: T.BORDER }]}>
              <Text style={[g.miniLabel, { color: T.MUTED }]}>Expenses</Text>
              <Text style={[g.miniVal, { color: EXP }]}>{fmt(totalExp)}</Text>
            </View>
          </View>
        </View>

        <Text style={[g.sectionTitle, { color: T.TEXT }]}>Recent Transactions</Text>
        {state.tx.length === 0
          ? <Text style={[g.empty, { color: T.MUTED }]}>No transactions yet. Tap + to add one.</Text>
          : state.tx.slice(0,6).map(tx => (
              <View key={tx.id} style={[g.row, { backgroundColor: T.SURF, borderColor: T.BORDER }]}>
                <View style={{ flex:1 }}>
                  <Text style={[g.rowTitle, { color: T.TEXT }]}>{tx.description}</Text>
                  <Text style={[g.rowSub, { color: T.MUTED }]}>{getCat(tx.category).label}  ·  {tx.date}</Text>
                </View>
                <Text style={[g.rowAmt, { color: tx.type==='income'?INC:EXP }]}>
                  {tx.type==='income'?'+':'-'}{fmt(tx.amount)}
                </Text>
                <TouchableOpacity onPress={() => dispatch({ type:'DEL_TX', id:tx.id })}
                  hitSlop={{ top:10, bottom:10, left:10, right:10 }} style={{ paddingLeft:10 }}>
                  <Text style={{ color: T.MUTED, fontSize:14 }}>✕</Text>
                </TouchableOpacity>
              </View>
            ))
        }

        {state.bud.length > 0 && <>
          <Text style={[g.sectionTitle, { color: T.TEXT }]}>Budget Overview</Text>
          {state.bud.map(b => {
            const spent = state.tx.filter(t=>t.type==='expense'&&t.category===b.category&&new Date(t.date).getMonth()===curMon()).reduce((s,t)=>s+t.amount,0);
            const pct   = b.limit>0 ? Math.min((spent/b.limit)*100,100) : 0;
            const color = spent>b.limit ? EXP : pct>=80 ? WARN : INC;
            return (
              <View key={b.id} style={[g.budCard, { backgroundColor: T.SURF, borderColor: T.BORDER }]}>
                <View style={{ flexDirection:'row', justifyContent:'space-between', marginBottom:8 }}>
                  <Text style={[g.rowTitle, { color: T.TEXT }]}>{getCat(b.category).label}</Text>
                  <Text style={[g.rowSub, { color: T.MUTED }]}>{fmt(spent)} / {fmt(b.limit)}</Text>
                </View>
                <View style={[g.barBg, { backgroundColor: T.SURF2 }]}>
                  <View style={[g.barFill, { width:pct+'%', backgroundColor:color }]} />
                </View>
              </View>
            );
          })}
        </>}
      </ScrollView>

      <TouchableOpacity style={[g.fab, { backgroundColor: T.ACCENT }]} onPress={() => setModal(true)}>
        <Text style={[g.fabTxt, { color: T.BG }]}>+</Text>
      </TouchableOpacity>
      <AddTxModal visible={modal} onClose={() => setModal(false)} T={T}
        onAdd={(p) => dispatch({ type:'ADD_TX', p })} />
    </View>
  );
}

function TransactionsScreen({ state, dispatch, T, onToggle, onSignOut }) {
  const [filter, setFilter] = useState('all');
  const [modal,  setModal]  = useState(false);
  const totalInc = state.tx.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const totalExp = state.tx.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const filtered = filter==='all' ? state.tx : state.tx.filter(t=>t.type===filter);

  return (
    <View style={{ flex:1, backgroundColor: T.BG }}>
      <Header T={T} title="Transactions" onToggle={onToggle} onSignOut={onSignOut} />
      <ScrollView contentContainerStyle={{ paddingBottom:30 }}>
        <View style={{ flexDirection:'row', gap:10, marginHorizontal:16, marginTop:14, marginBottom:14 }}>
          <View style={[g.miniCard, { flex:1, backgroundColor: T.SURF, borderColor: T.BORDER }]}>
            <Text style={[g.miniLabel, { color: T.MUTED }]}>Income</Text>
            <Text style={[g.miniVal, { color: INC }]}>{fmt(totalInc)}</Text>
          </View>
          <View style={[g.miniCard, { flex:1, backgroundColor: T.SURF, borderColor: T.BORDER }]}>
            <Text style={[g.miniLabel, { color: T.MUTED }]}>Expenses</Text>
            <Text style={[g.miniVal, { color: EXP }]}>{fmt(totalExp)}</Text>
          </View>
        </View>

        <View style={{ flexDirection:'row', gap:8, paddingHorizontal:16, marginBottom:14 }}>
          {[['all','All'],['income','Income'],['expense','Expenses']].map(([v,l]) => (
            <TouchableOpacity key={v} onPress={() => setFilter(v)}
              style={[g.pill, { borderColor: T.BORDER, backgroundColor: T.SURF },
                filter===v && { backgroundColor: T.ACCENT, borderColor: T.ACCENT }]}>
              <Text style={[g.pillTxt, { color: T.MUTED }, filter===v && { color: T.BG, fontWeight:'700' }]}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {filtered.length === 0
          ? <Text style={[g.empty, { color: T.MUTED }]}>No transactions found.</Text>
          : filtered.map(tx => (
              <View key={tx.id} style={[g.row, { backgroundColor: T.SURF, borderColor: T.BORDER }]}>
                <View style={{ flex:1 }}>
                  <Text style={[g.rowTitle, { color: T.TEXT }]}>{tx.description}</Text>
                  <Text style={[g.rowSub, { color: T.MUTED }]}>{getCat(tx.category).label}  ·  {tx.date}</Text>
                </View>
                <View style={{ alignItems:'flex-end', gap:3 }}>
                  <Text style={[g.rowAmt, { color: tx.type==='income'?INC:EXP }]}>
                    {tx.type==='income'?'+':'-'}{fmt(tx.amount)}
                  </Text>
                  <View style={{ backgroundColor: tx.type==='income'?'rgba(52,211,153,0.15)':'rgba(248,113,113,0.15)', borderRadius:100, paddingHorizontal:8, paddingVertical:2 }}>
                    <Text style={{ fontSize:10, fontWeight:'700', color: tx.type==='income'?INC:EXP }}>{tx.type}</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => dispatch({ type:'DEL_TX', id:tx.id })}
                  hitSlop={{ top:10, bottom:10, left:10, right:10 }} style={{ paddingLeft:10 }}>
                  <Text style={{ color: T.MUTED, fontSize:14 }}>✕</Text>
                </TouchableOpacity>
              </View>
            ))
        }
      </ScrollView>

      <TouchableOpacity style={[g.fab, { backgroundColor: T.ACCENT }]} onPress={() => setModal(true)}>
        <Text style={[g.fabTxt, { color: T.BG }]}>+</Text>
      </TouchableOpacity>
      <AddTxModal visible={modal} onClose={() => setModal(false)} T={T}
        onAdd={(p) => dispatch({ type:'ADD_TX', p })} />
    </View>
  );
}

function ChartsScreen({ state, T, onToggle, onSignOut }) {
  const totalInc = state.tx.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const totalExp = state.tx.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const maxBar   = Math.max(totalInc, totalExp, 1);
  const byCat    = CATS_EX
    .map(c => ({ ...c, color:CAT_COLORS[c.id], value:state.tx.filter(t=>t.type==='expense'&&t.category===c.id).reduce((s,t)=>s+t.amount,0) }))
    .filter(d => d.value > 0).sort((a,b) => b.value - a.value);

  return (
    <View style={{ flex:1, backgroundColor: T.BG }}>
      <Header T={T} title="Analytics" onToggle={onToggle} onSignOut={onSignOut} />
      <ScrollView contentContainerStyle={{ paddingBottom:30 }}>

        <View style={[g.card, { backgroundColor: T.SURF, borderColor: T.BORDER, marginTop:14 }]}>
          <Text style={[g.cardLabel, { color: T.MUTED }]}>MONTHLY OVERVIEW</Text>
          <View style={{ flexDirection:'row', gap:8 }}>
            {[['Income',totalInc,INC],['Expenses',totalExp,EXP],['Balance',totalInc-totalExp,totalInc-totalExp>=0?T.ACCENT:EXP]].map(([l,v,c]) => (
              <View key={l} style={[g.miniCard, { flex:1, backgroundColor: T.SURF2, borderColor: T.BORDER }]}>
                <Text style={[g.miniLabel, { color: T.MUTED }]}>{l}</Text>
                <Text style={[g.miniVal, { color:c }]}>{fmt(v)}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[g.card, { backgroundColor: T.SURF, borderColor: T.BORDER }]}>
          <Text style={[g.cardLabel, { color: T.MUTED }]}>INCOME VS EXPENSES</Text>
          {[['Income',totalInc,INC],['Expenses',totalExp,EXP]].map(([l,v,c]) => (
            <View key={l} style={{ marginBottom:14 }}>
              <View style={{ flexDirection:'row', justifyContent:'space-between', marginBottom:6 }}>
                <Text style={{ fontSize:14, color: T.TEXT }}>{l}</Text>
                <Text style={{ fontSize:14, fontWeight:'700', color:c }}>{fmt(v)}</Text>
              </View>
              <View style={[g.barBg, { backgroundColor: T.SURF2 }]}>
                <View style={[g.barFill, { width:(v/maxBar*100)+'%', backgroundColor:c }]} />
              </View>
            </View>
          ))}
        </View>

        <View style={[g.card, { backgroundColor: T.SURF, borderColor: T.BORDER }]}>
          <Text style={[g.cardLabel, { color: T.MUTED }]}>SPENDING BY CATEGORY</Text>
          {byCat.length === 0
            ? <Text style={{ color: T.MUTED, fontSize:13 }}>Add expenses to see a breakdown.</Text>
            : byCat.map(cat => {
                const pct = totalExp>0 ? (cat.value/totalExp*100) : 0;
                return (
                  <View key={cat.id} style={{ marginBottom:12 }}>
                    <View style={{ flexDirection:'row', justifyContent:'space-between', marginBottom:5 }}>
                      <Text style={{ fontSize:14, color: T.TEXT }}>{cat.label}</Text>
                      <Text style={{ fontSize:13, color: T.MUTED }}>{fmt(cat.value)}{'  '}
                        <Text style={{ color:cat.color, fontWeight:'700' }}>({Math.round(pct)}%)</Text>
                      </Text>
                    </View>
                    <View style={[g.barBg, { backgroundColor: T.SURF2 }]}>
                      <View style={[g.barFill, { width:pct+'%', backgroundColor:cat.color }]} />
                    </View>
                  </View>
                );
              })
          }
        </View>
      </ScrollView>
    </View>
  );
}

function BudgetScreen({ state, dispatch, T, onToggle, onSignOut }) {
  const [modal, setModal] = useState(false);
  const [cat,   setCat]   = useState('');
  const [limit, setLimit] = useState('');

  const getSpent = (catId) =>
    state.tx.filter(t=>t.type==='expense'&&t.category===catId&&new Date(t.date).getMonth()===curMon()).reduce((s,t)=>s+t.amount,0);

  const submit = () => {
    if (!cat || !limit) return;
    dispatch({ type:'ADD_BUD', p:{ category:cat, limit:parseFloat(limit) }});
    setCat(''); setLimit(''); setModal(false);
  };

  return (
    <View style={{ flex:1, backgroundColor: T.BG }}>
      <Header T={T} title="Budget Goals" onToggle={onToggle} onSignOut={onSignOut} />
      <ScrollView contentContainerStyle={{ paddingBottom:30 }}>
        <TouchableOpacity style={[g.addBtn, { backgroundColor: T.ACCENT, marginTop:14 }]}
          onPress={() => { setCat(''); setLimit(''); setModal(true); }}>
          <Text style={[g.addBtnTxt, { color: T.BG }]}>+ Set Budget Goal</Text>
        </TouchableOpacity>

        {state.bud.length === 0
          ? <Text style={[g.empty, { color: T.MUTED }]}>{'No budget goals yet.\nTap the button above to add one.'}</Text>
          : state.bud.map(b => {
              const spent = getSpent(b.category);
              const pct   = b.limit>0 ? Math.min((spent/b.limit)*100,100) : 0;
              const over  = spent > b.limit;
              const color = over ? EXP : pct>=80 ? WARN : INC;
              return (
                <View key={b.id} style={[g.budCard, { backgroundColor: T.SURF, borderColor: T.BORDER }]}>
                  <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
                    <Text style={[g.rowTitle, { color: T.TEXT }]}>{getCat(b.category).label}</Text>
                    <View style={{ flexDirection:'row', alignItems:'center', gap:12 }}>
                      <Text style={[g.rowSub, { color: T.MUTED }]}>{fmt(spent)} / {fmt(b.limit)}</Text>
                      <TouchableOpacity onPress={() => dispatch({ type:'DEL_BUD', id:b.id })}
                        hitSlop={{ top:10, bottom:10, left:10, right:10 }}>
                        <Text style={{ color: T.MUTED, fontSize:14 }}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={[g.barBg, { backgroundColor: T.SURF2 }]}>
                    <View style={[g.barFill, { width:pct+'%', backgroundColor:color }]} />
                  </View>
                  <View style={{ flexDirection:'row', justifyContent:'space-between', marginTop:6 }}>
                    <Text style={[g.rowSub, { color: T.MUTED }]}>{over ? 'Over by '+fmt(spent-b.limit) : fmt(b.limit-spent)+' left'}</Text>
                    <Text style={{ fontSize:12, fontWeight:'700', color }}>{Math.round(pct)}%</Text>
                  </View>
                </View>
              );
            })
        }
      </ScrollView>

      <Modal visible={modal} transparent animationType="slide" onRequestClose={() => setModal(false)}>
        <View style={{ flex:1, justifyContent:'flex-end', backgroundColor:'rgba(0,0,0,0.65)' }}>
          <View style={[mst.sheet, { backgroundColor: T.SURF }]}>
            <View style={[mst.handle, { backgroundColor: T.SURF2 }]} />
            <Text style={[mst.title, { color: T.TEXT }]}>Set Budget Goal</Text>
            <Text style={[mst.label, { color: T.MUTED }]}>CATEGORY</Text>
            <View style={mst.catGrid}>
              {CATS_EX.map(c => (
                <TouchableOpacity key={c.id} onPress={() => setCat(c.id)}
                  style={[mst.catBtn, { borderColor: T.BORDER, backgroundColor: T.SURF2 }, cat===c.id && { borderColor: T.ACCENT }]}>
                  <Text style={[mst.catTxt, { color: cat===c.id ? T.ACCENT : T.MUTED }]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[mst.label, { color: T.MUTED }]}>MONTHLY LIMIT ($)</Text>
            <TextInput style={[mst.input, { backgroundColor: T.SURF2, borderColor: T.BORDER, color: T.TEXT }]}
              placeholder="e.g. 400" placeholderTextColor={T.MUTED} value={limit} onChangeText={setLimit} keyboardType="number-pad" />
            <TouchableOpacity style={[mst.submitBtn, { backgroundColor: T.ACCENT }, (!cat||!limit) && { opacity:0.4 }]} onPress={submit}>
              <Text style={[mst.submitTxt, { color: T.BG }]}>Save Goal</Text>
            </TouchableOpacity>
            <TouchableOpacity style={mst.cancelBtn} onPress={() => setModal(false)}>
              <Text style={[mst.cancelTxt, { color: T.MUTED }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ═══════════════════════════════════════════════════════
//  ROOT APP
// ═══════════════════════════════════════════════════════
const TABS = [
  { key:'Home',   label:'Home'   },
  { key:'Txns',   label:'Txns'   },
  { key:'Charts', label:'Charts' },
  { key:'Budget', label:'Budget' },
];

function App() {
  const [session,  setSession]  = useState(null);
  const [authLoad, setAuthLoad] = useState(true);
  const [authView, setAuthView] = useState('signin'); // 'signin' | 'signup'
  const [isDark,   setIsDark]   = useState(true);
  const [tab,      setTab]      = useState('Home');
  const [state,    dispatch]    = useReducer(reducer, { tx:INIT_TX, bud:INIT_BUD, nextId:20 });

  const T            = isDark ? DARK : LIGHT;
  const toggleTheme  = () => setIsDark(d => !d);

  // ── Restore Supabase session on launch ────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoad(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setSession(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  // ── Loading while session restores ────────────────────
  if (authLoad) return <LoadingScreen />;

  // ── Unauthenticated — show auth screens ───────────────
  if (!session) {
    return (
      <View style={{ flex:1 }}>
        <StatusBar barStyle="light-content" backgroundColor="#0a0d14" />
        {authView === 'signin'
          ? <SignInScreen onSwitch={() => setAuthView('signup')} />
          : <SignUpScreen onSwitch={() => setAuthView('signin')} />
        }
      </View>
    );
  }

  // ── Authenticated — show main app ─────────────────────
  const screenProps = { state, dispatch, T, onToggle: toggleTheme, onSignOut: handleSignOut };

  const renderScreen = () => {
    switch (tab) {
      case 'Home':   return <HomeScreen         {...screenProps} />;
      case 'Txns':   return <TransactionsScreen {...screenProps} />;
      case 'Charts': return <ChartsScreen       state={state} T={T} onToggle={toggleTheme} onSignOut={handleSignOut} />;
      case 'Budget': return <BudgetScreen       {...screenProps} />;
      default:       return null;
    }
  };

  return (
    <View style={{ flex:1, backgroundColor: T.BG }}>
      <StatusBar barStyle={T.STATUS} backgroundColor={T.BG} />
      <SafeAreaView style={{ flex:1 }}>
        <View style={{ flex:1 }}>{renderScreen()}</View>
        <View style={[g.tabBar, { backgroundColor: T.SURF, borderTopColor: T.BORDER }]}>
          {TABS.map(t => (
            <TouchableOpacity key={t.key} style={g.tabItem} onPress={() => setTab(t.key)}>
              <Text style={[g.tabTxt, { color: tab===t.key ? T.ACCENT : T.MUTED },
                tab===t.key && g.tabTxtOn]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </SafeAreaView>
    </View>
  );
}

registerRootComponent(App);

// ─── GLOBAL STYLES ────────────────────────────────────
const g = StyleSheet.create({
  card:        { borderRadius:16, padding:16, marginHorizontal:16, marginBottom:14, borderWidth:1 },
  cardLabel:   { fontSize:11, fontWeight:'700', letterSpacing:2, marginBottom:12 },
  bigBal:      { fontSize:36, fontWeight:'800', marginBottom:14 },
  miniCard:    { borderRadius:10, padding:10, borderWidth:1 },
  miniLabel:   { fontSize:11, marginBottom:4 },
  miniVal:     { fontSize:16, fontWeight:'700' },
  sectionTitle:{ fontSize:14, fontWeight:'700', paddingHorizontal:16, marginTop:16, marginBottom:8 },
  empty:       { fontSize:13, textAlign:'center', marginTop:40, lineHeight:22, paddingHorizontal:32 },
  row:         { flexDirection:'row', alignItems:'center', borderRadius:12, padding:14, marginHorizontal:16, marginBottom:8, borderWidth:1, gap:8 },
  rowTitle:    { fontSize:14, fontWeight:'500' },
  rowSub:      { fontSize:12, marginTop:2 },
  rowAmt:      { fontSize:14, fontWeight:'700' },
  budCard:     { borderRadius:12, padding:14, marginHorizontal:16, marginBottom:10, borderWidth:1 },
  barBg:       { height:8, borderRadius:100, overflow:'hidden' },
  barFill:     { height:'100%', borderRadius:100 },
  fab:         { position:'absolute', bottom:20, right:20, width:56, height:56, borderRadius:18, alignItems:'center', justifyContent:'center', elevation:8, zIndex:10 },
  fabTxt:      { fontSize:32, fontWeight:'300', marginTop:-3 },
  addBtn:      { borderRadius:12, padding:14, alignItems:'center', marginHorizontal:16, marginBottom:16 },
  addBtnTxt:   { fontWeight:'700', fontSize:15 },
  pill:        { paddingHorizontal:16, paddingVertical:9, borderRadius:100, borderWidth:1 },
  pillTxt:     { fontSize:13, fontWeight:'500' },
  tabBar:      { flexDirection:'row', borderTopWidth:1, height:64 },
  tabItem:     { flex:1, alignItems:'center', justifyContent:'center' },
  tabTxt:      { fontSize:15, fontWeight:'600' },
  tabTxtOn:    { fontWeight:'800' },
});
