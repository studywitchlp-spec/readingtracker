import React, { useCallback, useEffect, useState } from 'react';
import { Image, Modal, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display/600SemiBold';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { StatusBar } from 'expo-status-bar';
import { ArrowDownUp, ArrowRight, BookOpen, Bookmark, Check, CircleCheck, LayoutGrid, List, Plus, Search, Settings2, Star, UserRound, X } from 'lucide-react-native';
import type { Session } from '@supabase/supabase-js';
import { type Book, type Status, coverFor, sampleBooks, statuses } from './src/library';
import { supabase } from './src/supabase';

const palette = { paper: '#f8f6f0', white: '#fffdf8', ink: '#222e27', muted: '#6e7367', green: '#354e3f', border: '#e7e2d7', gold: '#b37739' };
const fonts = { serif: 'PlayfairDisplay_600SemiBold', boldSerif: 'PlayfairDisplay_700Bold', regular: 'DMSans_400Regular', medium: 'DMSans_500Medium', semi: 'DMSans_600SemiBold', bold: 'DMSans_700Bold' };
const localKey = 'readingtracker-library-v1';
const filters = ['All books', ...statuses] as const;
const shelfIcons = { 'All books': BookOpen, Reading: BookOpen, Read: CircleCheck, 'Want to read': Bookmark };
type Filter = typeof filters[number];
type Draft = { title: string; author: string; status: Status; progress: string; rating: number; notes: string };
const emptyDraft: Draft = { title: '', author: '', status: 'Want to read', progress: '0', rating: 0, notes: '' };
const stateLabel = { Reading: 'Reading', Read: 'Finished', 'Want to read': 'Want to read' };

function Button({ label, onPress, icon: Icon, secondary = false, disabled = false }: {
  label: string; onPress: () => void; icon?: typeof Plus; secondary?: boolean; disabled?: boolean;
}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.button, secondary && s.secondary, (disabled || pressed) && { opacity: 0.65 }]}>
    {Icon && <Icon size={17} color={secondary ? palette.green : palette.white} />}
    <Text style={[s.buttonText, secondary && { color: palette.green }]}>{label}</Text>
  </Pressable>;
}

function IconButton({ label, icon: Icon, onPress, selected = false }: { label: string; icon: typeof Plus; onPress: () => void; selected?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.iconButton, selected && { backgroundColor: '#e8ece3' }]}>
    <Icon size={17} color={palette.green} />
  </Pressable>;
}

function Cover({ book, compact }: { book: Book; compact: boolean }) {
  const [missing, setMissing] = useState(false);
  useEffect(() => setMissing(false), [book.cover_url]);
  const [backgroundColor, color, ornament] = coverFor(book);
  if (book.cover_url && !missing) return <Image resizeMode="cover" source={{ uri: book.cover_url }} onError={() => setMissing(true)}
    style={[s.cover, compact && s.smallCover]} accessibilityIgnoresInvertColors />;
  return <View style={[s.cover, compact && s.smallCover, { backgroundColor }]}>
    <View style={[s.coverSpine, { borderRightColor: color }]} />
    <View style={[s.coverFrame, { borderColor: color }]}>
      <Text style={[s.coverDecoration, { color, fontSize: compact ? 11 : 26 }]}>{ornament}</Text>
      <Text numberOfLines={4} style={[s.coverTitle, { color, fontSize: compact ? 7 : book.title.length > 30 ? 15 : 20 }]}>{book.title}</Text>
      <Text numberOfLines={2} style={[s.coverAuthor, { color, fontSize: compact ? 4 : 7 }]}>{book.author}</Text>
    </View>
  </View>;
}

function BookCard({ book, list, width, onPress }: { book: Book; list: boolean; width: number; onPress: () => void }) {
  const badge = book.status === 'Read' ? '#e6ede3' : book.status === 'Reading' ? '#f4e8d4' : '#f0eae1';
  return <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${book.title}`} onPress={onPress}
    style={({ pressed }) => [s.card, list && s.listCard, { width, opacity: pressed ? 0.8 : 1 }]}>
    <View style={[s.coverStage, list && s.listStage]}><Cover book={book} compact={list} /></View>
    <View style={[s.cardBody, list && { flex: 1 }]}>
      <View style={[s.badge, { backgroundColor: badge }]}><Text style={s.badgeText}>{stateLabel[book.status]}</Text></View>
      <Text style={s.bookTitle} numberOfLines={2}>{book.title}</Text>
      <Text style={s.mutedText} numberOfLines={1}>{book.author}</Text>
      {book.status === 'Reading' && <View style={s.progressRow}>
        <View style={s.progressTrack}><View style={[s.progressFill, { width: `${book.progress}%` }]} /></View>
        <Text style={s.smallText}>{book.progress}%</Text>
      </View>}
      {book.rating > 0 && book.status !== 'Reading' && <View style={s.stars}>
        {[1, 2, 3, 4, 5].map(star => <Star key={star} size={13} color={star <= book.rating ? palette.gold : '#c5beae'} fill={star <= book.rating ? palette.gold : 'none'} />)}
      </View>}
    </View>
  </Pressable>;
}

export default function App() {
  const [loaded] = useFonts({ PlayfairDisplay_600SemiBold, PlayfairDisplay_700Bold, DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold });
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  const gutter = desktop ? 42 : width >= 600 ? 28 : 18;
  const bodyWidth = Math.min(1320, width - (desktop ? 226 : 0)) - gutter * 2;
  const columns = bodyWidth >= 980 ? 4 : bodyWidth >= 670 ? 3 : 2;
  const gap = width < 600 ? 12 : 18;
  const [local, setLocal] = useState<Book[]>(sampleBooks);
  const [localReady, setLocalReady] = useState(false);
  const [remoteBooks, setRemoteBooks] = useState<Book[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [filter, setFilter] = useState<Filter>('All books');
  const [query, setQuery] = useState('');
  const [list, setList] = useState(false);
  const [alphabetical, setAlphabetical] = useState(false);
  const [panel, setPanel] = useState<'book' | 'account' | null>(null);
  const [editing, setEditing] = useState<Book | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [libraryError, setLibraryError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const userId = session?.user.id;
  const books = userId ? remoteBooks : local;

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(localKey).then(raw => {
      if (raw && active) setLocal(JSON.parse(raw));
    }).catch(() => {
      if (active) setLibraryError('This device could not load its saved library.');
    }).finally(() => { if (active) setLocalReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    if (!supabase || !userId) return;
    const client = supabase;
    const library = await client.from('books').select().eq('user_id', userId).order('created_at', { ascending: false });
    if ((await client.auth.getSession()).data.session?.user.id !== userId) return;
    if (library.data) setRemoteBooks(library.data);
    setLibraryError(library.error?.message || '');
  }, [userId]);

  useEffect(() => {
    setRemoteBooks([]);
    setLibraryError('');
    if (!userId) return;
    void refresh();
    const timer = setInterval(() => void refresh(), 30000);
    return () => clearInterval(timer);
  }, [refresh, userId]);

  function open(which: typeof panel) {
    setNotice('');
    setPassword('');
    setConfirmDelete(false);
    setPanel(which);
  }

  function edit(book: Book | null) {
    setEditing(book);
    setDraft(book ? { ...book, progress: String(book.progress) } : { ...emptyDraft, status: filter === 'All books' ? 'Want to read' : filter });
    open('book');
  }

  async function updateLocal(next: Book[]) {
    await AsyncStorage.setItem(localKey, JSON.stringify(next));
    setLocal(next);
  }

  async function submitBook(remove = false) {
    if (busy || (!userId && !localReady)) return;
    const title = draft.title.trim();
    const author = draft.author.trim();
    if (!remove && (!title || !author)) { setNotice('Enter a title and author.'); return; }
    const progress = draft.status === 'Read' ? 100 : draft.status === 'Want to read' ? 0 : Number(draft.progress || '0');
    if (!remove && (!Number.isInteger(progress) || progress < 0 || progress > 100)) { setNotice('Enter a whole number from 0 to 100.'); return; }
    const values = { title, author, status: draft.status, progress, rating: draft.rating, notes: draft.notes };
    setBusy(true);
    setNotice('');
    try {
      if (supabase && userId) {
        const table = supabase.from('books');
        const result = remove && editing ? await table.delete().eq('id', editing.id).eq('user_id', userId)
          : editing ? await table.update(values).eq('id', editing.id).eq('user_id', userId)
          : await table.insert({ ...values, user_id: userId });
        if (result.error) throw result.error;
        await refresh();
      } else {
        const next = remove ? local.filter(book => book.id !== editing?.id) : editing
          ? local.map(book => book.id === editing.id ? { ...book, ...values } : book)
          : [{ ...values, id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`, cover_url: null }, ...(local === sampleBooks ? [] : local)];
        await updateLocal(next);
      }
      if (!remove && filter !== 'All books' && draft.status !== filter) setFilter('All books');
      setPanel(null);
    } catch (error) {
      setNotice((error as { message?: string }).message ?? 'Could not save the book.');
    } finally {
      setBusy(false);
    }
  }

  async function auth(action: 'signin' | 'signup' | 'signout') {
    if (!supabase || busy) return;
    if (action !== 'signout' && (!email.trim() || password.length < 8)) { setNotice('Enter your email and a password with at least 8 characters.'); return; }
    setBusy(true);
    setNotice('');
    try {
      const credentials = { email: email.trim(), password };
      if (action === 'signup') {
        const { data, error } = await supabase.auth.signUp(credentials);
        if (error) throw error;
        if (!data.session) { setNotice('Check your email to confirm your account, then sign in.'); return; }
      } else {
        const { error } = action === 'signin' ? await supabase.auth.signInWithPassword(credentials) : await supabase.auth.signOut();
        if (error) throw error;
      }
      setPanel(null);
    } catch (error) {
      setNotice((error as { message?: string }).message ?? 'Account request failed.');
    } finally { setBusy(false); }
  }

  const search = query.trim().toLowerCase();
  const filtered = books.filter(book => (filter === 'All books' || filter === book.status) && `${book.title} ${book.author}`.toLowerCase().includes(search));
  if (alphabetical) filtered.sort((a, b) => a.title.localeCompare(b.title));
  const stats = [
    { label: 'Books in library', icon: LayoutGrid, count: books.length, filter: 'All books' },
    { label: 'Currently reading', icon: BookOpen, count: books.filter(book => book.status === 'Reading').length, filter: 'Reading' },
    { label: 'Books finished', icon: CircleCheck, count: books.filter(book => book.status === 'Read').length, filter: 'Read' },
  ] as const;

  if (!loaded) return <View style={s.root} />;
  return <SafeAreaView style={s.root}>
    <StatusBar style="dark" />
    <View style={s.shell}>
      {desktop && <View style={s.sidebar}>
        <View style={s.brand}><View style={s.brandIcon}><BookOpen color="#fbf7e8" size={22} /></View><View><Text style={s.brandName}>Reading Tracker</Text><Text style={s.brandSub}>YOUR READING JOURNAL</Text></View></View>
        <Text style={s.navLabel}>LIBRARY</Text>
        {filters.map(item => {
          const Icon = shelfIcons[item];
          return <Pressable key={item} accessibilityRole="button" onPress={() => setFilter(item)} style={[s.navItem, filter === item && s.navSelected]}>
            <Icon size={18} color={palette.green} /><Text style={[s.navText, filter === item && { fontFamily: fonts.bold }]}>{item === 'All books' ? 'My library' : item === 'Read' ? 'Finished' : item}</Text>
          </Pressable>;
        })}
        <View style={s.sideBottom}>
          <Pressable accessibilityRole="button" onPress={() => open('account')} style={s.accountCard}>
            <View style={s.accountIcon}><UserRound size={17} color={palette.green} /></View>
            <View style={{ flex: 1 }}><Text style={s.accountTitle}>Account settings</Text><Text style={s.smallText}>{session ? 'Cloud library' : 'On this device'}</Text></View>
            <ArrowRight size={15} color={palette.green} />
          </Pressable>
        </View>
      </View>}
      <ScrollView style={s.scroll} contentContainerStyle={s.scrollBody} keyboardShouldPersistTaps="handled">
        <View style={[s.main, { paddingHorizontal: gutter }]}>
          <View style={s.topBar}>
            {desktop ? <View style={s.breadcrumb}><BookOpen size={16} color={palette.green} /><Text style={s.mutedText}>My library</Text></View>
              : <View style={s.brand}><View style={s.brandIcon}><BookOpen color="#fbf7e8" size={20} /></View><Text style={s.brandName}>Reading Tracker</Text></View>}
            <View style={s.topActions}>
              {!desktop && <IconButton label="Account settings" icon={Settings2} onPress={() => open('account')} />}
              {desktop && <Button label="Add book" icon={Plus} onPress={() => edit(null)} />}
            </View>
          </View>
          <View style={[s.hero, !desktop && s.heroMobile]}>
            <Image source={require('./assets/reading-hero.jpg')} resizeMode="cover" style={[s.heroImage, !desktop && { width: '100%' }]} />
            {!desktop && <View style={s.heroShade} />}
            <View style={[s.heroContent, !desktop && { padding: 23 }]}>
              <Text accessibilityRole="header" style={[s.heroTitle, !desktop && { fontSize: 35 }]}>My reading journal</Text>
              <Text style={s.heroSub}>A little space for every story.</Text>
              <Pressable accessibilityRole="button" onPress={() => edit(null)} style={s.heroButton}><Plus size={17} color={palette.green} /><Text style={s.heroButtonText}>Add a book</Text></Pressable>
            </View>
          </View>
          <View style={[s.stats, { gap }]}>
            {stats.map(({ label, icon: Icon, count, filter: next }) => <Pressable accessibilityRole="button" key={label}
              onPress={() => setFilter(next)} style={[s.stat, !desktop && s.smallStat]}>
              <View style={s.statIcon}><Icon size={19} color={palette.green} /></View>
              <View><Text style={s.statNumber}>{count}</Text><Text style={s.statLabel}>{label}</Text></View>
            </Pressable>)}
          </View>
          <View style={[s.shelfHeader, bodyWidth < 640 && { alignItems: 'stretch', flexDirection: 'column', gap: 12 }]}>
            <View><Text accessibilityRole="header" style={s.heading}>My bookshelf</Text><Text style={s.mutedText}>{books === sampleBooks ? 'Sample library · add a book to start your own' : `${books.length} ${books.length === 1 ? 'book' : 'books'} in your collection`}</Text></View>
            <View style={s.tools}>
              <View style={s.search}><Search size={17} color={palette.muted} /><TextInput accessibilityLabel="Search books" placeholder="Search books…" placeholderTextColor={palette.muted}
                style={s.searchInput} value={query} onChangeText={setQuery} /><IconButtonIfQuery query={query} clear={() => setQuery('')} /></View>
              <IconButton label={alphabetical ? 'Sort by newest' : 'Sort by title'} icon={ArrowDownUp} selected={alphabetical} onPress={() => setAlphabetical(!alphabetical)} />
              <IconButton label={list ? 'Grid view' : 'List view'} icon={list ? LayoutGrid : List} selected={list} onPress={() => setList(!list)} />
            </View>
          </View>
          <View style={s.filters}>
            {filters.map(item => <Pressable accessibilityRole="button" accessibilityState={{ selected: filter === item }} key={item} onPress={() => setFilter(item)} style={[s.filter, filter === item && s.activeFilter]}>
              <Text style={[s.filterText, filter === item && { color: palette.white }]}>{item === 'Read' ? 'Finished' : item}</Text>
            </Pressable>)}
          </View>
          {libraryError ? <Text accessibilityRole="alert" style={s.notice}>{libraryError}</Text> : null}
          {filtered.length ? <View style={[s.books, { gap }]}>
            {filtered.map(book => <BookCard key={book.id} book={book} list={list} width={list ? bodyWidth : (bodyWidth - gap * (columns - 1)) / columns - 0.3} onPress={() => edit(book)} />)}
          </View> : <View style={s.empty}><BookOpen size={28} color={palette.green} /><Text accessibilityRole="header" style={s.headingSmall}>{search ? 'No matching books' : 'This shelf is empty'}</Text>
            <Text style={s.mutedText}>{search ? 'Try a different title or author.' : 'Add a book to get started.'}</Text>
            {!search && <Button label="Add a book" icon={Plus} onPress={() => edit(null)} />}
          </View>}
        </View>
      </ScrollView>
    </View>
    <Modal transparent visible={panel !== null} animationType="fade" onRequestClose={() => { if (!busy) setPanel(null); }}>
      <View style={s.overlay}>
        <View style={s.dialog} accessibilityViewIsModal>
          <View style={s.dialogHeader}>
            <Text accessibilityRole="header" style={s.headingSmall}>{panel === 'book' ? editing ? 'Edit book' : 'Add a book' : 'Account settings'}</Text>
            <IconButton label="Close dialog" icon={X} onPress={() => { if (!busy) setPanel(null); }} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.dialogBody}>
            {panel === 'book' && <>
              <Field label="Title" value={draft.title} maxLength={300} onChangeText={title => setDraft({ ...draft, title })} />
              <Field label="Author" value={draft.author} maxLength={300} onChangeText={author => setDraft({ ...draft, author })} />
              <Text style={s.label}>Shelf</Text>
              <View style={s.filters}>{statuses.map(status => <Pressable accessibilityRole="button" accessibilityState={{ selected: status === draft.status }} key={status}
                onPress={() => setDraft({ ...draft, status })} style={[s.filter, status === draft.status && s.activeFilter]}>
                <Text style={[s.filterText, status === draft.status && { color: palette.white }]}>{stateLabel[status]}</Text></Pressable>)}</View>
              {draft.status === 'Reading' && <Field label="Progress (%)" value={draft.progress} keyboardType="number-pad" maxLength={3} onChangeText={progress => setDraft({ ...draft, progress })} />}
              <Text style={s.label}>Rating</Text>
              <View style={s.ratingRow}>{[1, 2, 3, 4, 5].map(rating => <Pressable key={rating} accessibilityRole="button" accessibilityLabel={`Rate ${rating} of 5`} onPress={() => setDraft({ ...draft, rating: rating === draft.rating ? 0 : rating })}>
                <Star size={24} color={palette.gold} fill={rating <= draft.rating ? palette.gold : 'none'} /></Pressable>)}</View>
              <Field label="Notes" value={draft.notes} onChangeText={notes => setDraft({ ...draft, notes })} maxLength={5000} multiline />
              <View style={s.dialogActions}>
                {editing && <Button label={confirmDelete ? 'Confirm removal' : 'Remove book'} secondary disabled={busy} onPress={() => confirmDelete ? void submitBook(true) : setConfirmDelete(true)} />}
                <Button label={busy ? 'Saving…' : 'Save book'} icon={Check} disabled={busy || (!userId && !localReady)} onPress={() => void submitBook()} />
              </View>
            </>}
            {panel === 'account' && (!supabase ? <Text style={s.mutedText}>Your library is saved on this device. Cloud sign-in will be available when the app is connected to Supabase.</Text> : session ? <>
              <Text style={s.mutedText}>Signed in as {session.user.email}.</Text>
              <Button label="Sign out" secondary disabled={busy} onPress={() => void auth('signout')} />
            </> : <>
              <Text style={s.mutedText}>Sign in to open your cloud library across devices. Books added as a guest stay on this device.</Text>
              <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
              <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
              <View style={s.dialogActions}><Button label="Create account" secondary disabled={busy} onPress={() => void auth('signup')} /><Button label="Sign in" disabled={busy} onPress={() => void auth('signin')} /></View>
            </>)}
            {notice ? <Text accessibilityRole="alert" style={s.notice}>{notice}</Text> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  </SafeAreaView>;
}

function IconButtonIfQuery({ query, clear }: {query: string; clear: () => void}) {
  return query ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={clear}><X size={15} color={palette.muted} /></Pressable> : null;
}

function Field({ label, ...props }: React.ComponentProps<typeof TextInput> & { label: string }) {
  return <View style={s.fieldGroup}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label}
    placeholderTextColor={palette.muted} style={[s.field, props.multiline && { minHeight: 80, textAlignVertical: 'top' }]} {...props} /></View>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.paper },
  shell: { flex: 1, flexDirection: 'row' },
  sidebar: { width: 226, paddingHorizontal: 19, paddingTop: 27, paddingBottom: 18, borderRightWidth: 1, borderColor: palette.border, backgroundColor: '#f3f0e7' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.green },
  brandName: { color: palette.ink, fontFamily: fonts.boldSerif, fontSize: 17 },
  brandSub: { fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.25, color: palette.muted, marginTop: 4 },
  navLabel: { fontFamily: fonts.bold, fontSize: 10, color: palette.muted, marginLeft: 12, marginTop: 51, marginBottom: 11, letterSpacing: 1.4 },
  navItem: { paddingVertical: 12, paddingHorizontal: 12, gap: 10, flexDirection: 'row', alignItems: 'center', borderRadius: 8, marginBottom: 3 },
  navSelected: { backgroundColor: '#e3e9df' },
  navText: { fontFamily: fonts.medium, fontSize: 14, color: palette.ink },
  sideBottom: { flex: 1, justifyContent: 'flex-end', gap: 10 },
  accountCard: { flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderColor: palette.border, borderRadius: 11, padding: 10, backgroundColor: '#faf7ed' },
  accountIcon: { borderRadius: 8, width: 32, height: 32, backgroundColor: '#eee4d1', alignItems: 'center', justifyContent: 'center' },
  accountTitle: { fontFamily: fonts.bold, fontSize: 13, color: palette.ink },
  scroll: { flex: 1 },
  scrollBody: { alignItems: 'center' },
  main: { width: '100%', maxWidth: 1320, paddingBottom: 40 },
  topBar: { minHeight: 78, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  topActions: { flexDirection: 'row', gap: 7 },
  breadcrumb: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 15, minHeight: 42, borderRadius: 8, backgroundColor: palette.green },
  secondary: { backgroundColor: palette.white, borderWidth: 1, borderColor: palette.border },
  buttonText: { fontFamily: fonts.bold, color: palette.white, fontSize: 13 },
  iconButton: { width: 40, height: 40, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.border, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  hero: { minHeight: 254, borderRadius: 16, overflow: 'hidden', backgroundColor: '#263222', justifyContent: 'center' },
  heroMobile: { minHeight: 224 },
  heroImage: { position: 'absolute', right: 0, top: 0, height: '100%', width: '65%', ...Platform.select({ web: { maskImage: 'linear-gradient(to right, transparent, black 30%)' } as object }) },
  heroShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(25,40,30,0.46)' },
  heroContent: { paddingHorizontal: 35, paddingVertical: 27, alignItems: 'flex-start' },
  heroTitle: { fontFamily: fonts.boldSerif, fontSize: 48, color: '#fffaf0', marginBottom: 8, letterSpacing: -1 },
  heroSub: { fontFamily: fonts.regular, color: '#eae4d1', fontSize: 15 },
  heroButton: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#f5ebd6', minHeight: 41, borderRadius: 8, paddingHorizontal: 13, marginTop: 21 },
  heroButtonText: { fontFamily: fonts.bold, fontSize: 13, color: palette.green },
  stats: { flexDirection: 'row', marginTop: 20, marginBottom: 33 },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 82, padding: 13, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.border, borderRadius: 11 },
  smallStat: { flexDirection: 'column', alignItems: 'flex-start', gap: 5, padding: 9 },
  statIcon: { width: 39, height: 39, justifyContent: 'center', alignItems: 'center', backgroundColor: '#edf0e8', borderRadius: 9 },
  statNumber: { fontFamily: fonts.boldSerif, color: palette.ink, fontSize: 23 },
  statLabel: { fontFamily: fonts.medium, color: palette.muted, fontSize: 11 },
  shelfHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 18, marginBottom: 16 },
  heading: { fontFamily: fonts.boldSerif, color: palette.ink, fontSize: 33, letterSpacing: -0.45, marginBottom: 4 },
  headingSmall: { fontFamily: fonts.boldSerif, color: palette.ink, fontSize: 23, flexShrink: 1 },
  mutedText: { fontFamily: fonts.regular, color: palette.muted, fontSize: 13 },
  smallText: { fontFamily: fonts.medium, color: palette.muted, fontSize: 11 },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  search: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: palette.white, paddingHorizontal: 10, borderWidth: 1, borderColor: palette.border, borderRadius: 8, height: 40, minWidth: 120 },
  searchInput: { flex: 1, minWidth: 0, fontFamily: fonts.regular, fontSize: 13, color: palette.ink, ...Platform.select({ web: { outlineStyle: 'none' } as object }) },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 15 },
  filter: { borderRadius: 20, minHeight: 32, justifyContent: 'center', paddingHorizontal: 12, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.border },
  activeFilter: { backgroundColor: palette.green, borderColor: palette.green },
  filterText: { fontFamily: fonts.semi, color: palette.green, fontSize: 12 },
  books: { flexDirection: 'row', flexWrap: 'wrap' },
  card: { backgroundColor: palette.white, overflow: 'hidden', borderWidth: 1, borderColor: palette.border, borderRadius: 12 },
  listCard: { flexDirection: 'row', alignItems: 'stretch' },
  coverStage: { height: 172, alignItems: 'center', justifyContent: 'center', backgroundColor: '#eee8dc', borderBottomWidth: 1, borderColor: palette.border },
  listStage: { width: 83, height: 'auto', minHeight: 102, alignSelf: 'stretch', borderBottomWidth: 0, borderRightWidth: 1 },
  cover: { width: 101, height: 143, borderRadius: 3, overflow: 'hidden', justifyContent: 'center', padding: 7, elevation: 5,
    ...Platform.select({ web: { boxShadow: '5px 7px 12px #382b2445' } as object }) },
  smallCover: { width: 46, height: 66, padding: 4 },
  coverSpine: { position: 'absolute', top: 0, bottom: 0, left: 4, borderRightWidth: 1, opacity: 0.28 },
  coverFrame: { flex: 1, borderWidth: 1, borderRadius: 1, alignItems: 'center', justifyContent: 'space-evenly', paddingHorizontal: 3 },
  coverDecoration: { fontFamily: fonts.serif, textAlign: 'center' },
  coverTitle: { fontFamily: fonts.serif, textAlign: 'center' },
  coverAuthor: { fontFamily: fonts.bold, textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.6 },
  cardBody: { padding: 11, minHeight: 121, gap: 4 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 5, marginBottom: 2 },
  badgeText: { fontFamily: fonts.bold, fontSize: 10, color: palette.green },
  bookTitle: { fontFamily: fonts.boldSerif, fontSize: 16, color: palette.ink },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 4 },
  progressTrack: { height: 5, backgroundColor: '#ebe9df', flex: 1, borderRadius: 5, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: palette.green },
  stars: { flexDirection: 'row', gap: 2, marginTop: 4 },
  empty: { alignItems: 'center', gap: 9, borderWidth: 1, borderColor: palette.border, borderRadius: 12, padding: 25, backgroundColor: palette.white },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#202e24a8', padding: 16 },
  dialog: { maxWidth: 500, maxHeight: '91%', width: '100%', borderRadius: 15, backgroundColor: palette.white, overflow: 'hidden' },
  dialogHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: 17, borderBottomWidth: 1, borderColor: palette.border },
  dialogBody: { padding: 17, gap: 10 },
  dialogActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 6 },
  label: { fontFamily: fonts.bold, fontSize: 13, color: palette.ink },
  fieldGroup: { gap: 5 },
  field: { fontFamily: fonts.regular, color: palette.ink, borderWidth: 1, borderColor: palette.border, borderRadius: 8, paddingHorizontal: 11, paddingVertical: 9, minHeight: 41, backgroundColor: palette.paper },
  ratingRow: { flexDirection: 'row', gap: 9 },
  notice: { color: palette.ink, backgroundColor: '#f3e9d7', borderRadius: 7, padding: 9, fontFamily: fonts.medium, fontSize: 13 },
});
