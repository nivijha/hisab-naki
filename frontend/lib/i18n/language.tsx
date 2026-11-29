'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type AppLanguage = 'en' | 'hi';

type Dict = Record<string, string>;

const EN: Dict = {
  'nav.dashboard': 'Dashboard',
  'nav.transactions': 'Transactions',
  'nav.customers': 'Customers',
  'nav.switchBusiness': 'Switch Business',
  'nav.profile': 'Profile',
  'nav.signOut': 'Sign out',
  'nav.openMenu': 'Open navigation menu',
  'nav.closeMenu': 'Close navigation menu',
  'nav.expandSidebar': 'Expand sidebar',
  'nav.collapseSidebar': 'Collapse sidebar',
  'nav.dashboardNav': 'Dashboard navigation',

  'dashboard.dailyLedger': 'Daily ledger',
  'dashboard.subtitle': 'Voice-first digital ledger',
  'dashboard.voiceInput': 'Voice input',
  'dashboard.tapToSpeak': 'Tap to speak',
  'dashboard.listening': 'Listening… speak now',
  'dashboard.startingMic': 'Starting microphone…',
  'dashboard.processing': 'Processing your speech…',
  'dashboard.cancel': 'Cancel',
  'dashboard.reviewBelow': 'Review the transaction below',
  'dashboard.tryExample': 'Try saying',
  'dashboard.voiceInstructions': 'Speak naturally in Hindi or Hinglish',
  'dashboard.manualEntry': 'Manual entry',
  'dashboard.quickActions': 'Quick actions',
  'dashboard.addTransaction': 'Add Transaction',
  'dashboard.viewTransactions': 'View Transactions',
  'dashboard.manageCustomers': 'Manage Customers',
  'dashboard.viewAllCustomers': 'View All Customers',
  'dashboard.voiceCancelled': 'Cancelled. Tap the mic to try again.',
  'dashboard.micCancelled': 'Microphone startup cancelled. You can try again when ready.',
  'dashboard.confirmTransaction': 'Confirm transaction',
  'dashboard.reviewBeforeSaving': 'Review before saving. Voice capture is not a saved transaction.',
  'dashboard.recognized': 'Recognized',
  'dashboard.type': 'Type',
  'dashboard.amount': 'Amount',
  'dashboard.customer': 'Customer',
  'dashboard.description': 'Description',
  'dashboard.confirm': 'Confirm',
  'dashboard.confirming': 'Confirming…',
  'dashboard.todaysSales': 'Sales Today',
  'dashboard.todaysExpenses': 'Expenses Today',
  'dashboard.paymentsReceived': 'Money Collected Today',
  'dashboard.newCredit': 'New Credit Today',
  'dashboard.totalOutstanding': 'Total Customer Dues',
  'dashboard.recentTransactions': 'Recent transactions',
  'dashboard.viewAll': 'View All',
  'dashboard.manage': 'Manage',
  'dashboard.noRecent': 'No recent transactions',
  'dashboard.noCustomers': 'No customers yet.',
  'dashboard.loadingRecent': 'Loading recent transactions…',
  'dashboard.loadingCustomers': 'Loading customers…',
  'dashboard.loadingSummary': 'Loading dashboard summary…',
  'dashboard.summaryError': "Couldn't load dashboard summary.",
  'dashboard.recentError': "Couldn't load recent transactions.",
  'dashboard.customersError': "Couldn't load customers.",
  'dashboard.retry': 'Retry',
  'dashboard.txn': 'transaction',
  'dashboard.txns': 'transactions',

  'common.loading': 'Loading…',
  'common.retry': 'Retry',
  'common.dismiss': 'Dismiss',
  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.close': 'Close',
  'common.edit': 'Edit',
  'common.delete': 'Delete',
  'common.search': 'Search',
  'common.backToDashboard': 'Back to dashboard',
  'common.noDescription': 'No description',
  'common.uncertain': 'We could not confirm the result.',
  'profile.title': 'Profile',
  'profile.subtitle': 'Manage your account settings',
  'profile.personalInfo': 'Personal Information',
  'profile.viewDetails': 'View your account details',
  'profile.displayName': 'Display Name',
  'profile.email': 'Email',
  'profile.phone': 'Phone',
  'profile.emailCannotChange': 'Email cannot be changed',
  'profile.phoneCannotChange': 'Phone cannot be changed',
  'profile.dangerZone': 'Danger Zone',
  'profile.irreversible': 'Irreversible actions',
  'profile.signOut': 'Sign Out',
  'profile.accountInfo': 'Account Information',
  'profile.readOnly': 'Read-only account details',
  'profile.userId': 'User ID',
  'profile.memberSince': 'Member since',
  'profile.phoneVerified': 'Phone verified',
  'profile.notVerified': 'Not verified',
  'profile.notAvailable': 'Not available',
  'profile.invalidDate': 'Invalid date',
  'profile.unableToLoad': 'Unable to load profile',
  'profile.tryAgain': 'Please try again or',
  'profile.signIn': 'sign in',
  'profile.language': 'Language',
  'profile.languageDesc': 'Choose how HisabNaki is displayed',
  'profile.english': 'English',
  'profile.hindi': 'Hindi',
};

const HI: Dict = {
  'nav.dashboard': 'डैशबोर्ड',
  'nav.transactions': 'लेन-देन',
  'nav.customers': 'ग्राहक',
  'nav.switchBusiness': 'व्यवसाय बदलें',
  'nav.profile': 'प्रोफ़ाइल',
  'nav.signOut': 'साइन आउट',
  'nav.openMenu': 'नेविगेशन मेनू खोलें',
  'nav.closeMenu': 'नेविगेशन मेनू बंद करें',
  'nav.expandSidebar': 'साइडबार विस्तार करें',
  'nav.collapseSidebar': 'साइडबार संक्षिप्त करें',
  'nav.dashboardNav': 'डैशबोर्ड नेविगेशन',

  'dashboard.dailyLedger': 'दैनिक बहीखाता',
  'dashboard.subtitle': 'आवाज़-आधारित डिजिटल बहीखाता',
  'dashboard.voiceInput': 'आवाज़ इनपुट',
  'dashboard.tapToSpeak': 'बोलने के लिए टैप करें',
  'dashboard.listening': 'सुन रहा हूँ… अब बोलें',
  'dashboard.startingMic': 'माइक्रोफ़ोन शुरू हो रहा है…',
  'dashboard.processing': 'आपकी आवाज़ प्रोसेस हो रही है…',
  'dashboard.cancel': 'रद्द करें',
  'dashboard.reviewBelow': 'नीचे लेन-देन की समीक्षा करें',
  'dashboard.tryExample': 'बोलकर देखें',
  'dashboard.voiceInstructions': 'हिंदी या हिंग्लिश में सामान्य रूप से बोलें',
  'dashboard.manualEntry': 'मैन्युअल एंट्री',
  'dashboard.quickActions': 'त्वरित कार्रवाइयाँ',
  'dashboard.addTransaction': 'लेन-देन जोड़ें',
  'dashboard.viewTransactions': 'लेन-देन देखें',
  'dashboard.manageCustomers': 'ग्राहक प्रबंधन',
  'dashboard.viewAllCustomers': 'सभी ग्राहक देखें',
  'dashboard.voiceCancelled': 'रद्द किया गया। फिर से कोशिश करने के लिए माइक टैप करें।',
  'dashboard.micCancelled': 'माइक्रोफ़ोन शुरू करना रद्द किया गया। तैयार होने पर फिर कोशिश करें।',
  'dashboard.confirmTransaction': 'लेन-देन की पुष्टि करें',
  'dashboard.reviewBeforeSaving': 'सहेजने से पहले समीक्षा करें। आवाज़ कैप्चर सहेजा गया लेन-देन नहीं है।',
  'dashboard.recognized': 'पहचाना गया',
  'dashboard.type': 'प्रकार',
  'dashboard.amount': 'राशि',
  'dashboard.customer': 'ग्राहक',
  'dashboard.description': 'विवरण',
  'dashboard.confirm': 'पुष्टि करें',
  'dashboard.confirming': 'पुष्टि हो रही है…',
  'dashboard.todaysSales': 'आज की बिक्री',
  'dashboard.todaysExpenses': 'आज का खर्च',
  'dashboard.paymentsReceived': 'आज प्राप्त राशि',
  'dashboard.newCredit': 'आज का नया उधार',
  'dashboard.totalOutstanding': 'कुल ग्राहक बकाया',
  'dashboard.recentTransactions': 'हाल के लेन-देन',
  'dashboard.viewAll': 'सभी देखें',
  'dashboard.manage': 'प्रबंधित करें',
  'dashboard.noRecent': 'कोई हाल का लेन-देन नहीं',
  'dashboard.noCustomers': 'अभी कोई ग्राहक नहीं।',
  'dashboard.loadingRecent': 'हाल के लेन-देन लोड हो रहे हैं…',
  'dashboard.loadingCustomers': 'ग्राहक लोड हो रहे हैं…',
  'dashboard.loadingSummary': 'डैशबोर्ड सारांश लोड हो रहा है…',
  'dashboard.summaryError': 'डैशबोर्ड सारांश लोड नहीं हो सका।',
  'dashboard.recentError': 'हाल के लेन-देन लोड नहीं हो सके।',
  'dashboard.customersError': 'ग्राहक लोड नहीं हो सके।',
  'dashboard.retry': 'फिर कोशिश करें',
  'dashboard.txn': 'लेन-देन',
  'dashboard.txns': 'लेन-देन',

  'common.loading': 'लोड हो रहा है…',
  'common.retry': 'फिर कोशिश करें',
  'common.dismiss': 'हटाएँ',
  'common.save': 'सहेजें',
  'common.cancel': 'रद्द करें',
  'common.close': 'बंद करें',
  'common.edit': 'संपादित करें',
  'common.delete': 'हटाएँ',
  'common.search': 'खोजें',
  'common.backToDashboard': 'डैशबोर्ड पर वापस',
  'common.noDescription': 'कोई विवरण नहीं',
  'common.uncertain': 'हम परिणाम की पुष्टि नहीं कर सके।',
  'profile.title': 'प्रोफ़ाइल',
  'profile.subtitle': 'अपनी खाता सेटिंग प्रबंधित करें',
  'profile.personalInfo': 'व्यक्तिगत जानकारी',
  'profile.viewDetails': 'अपने खाते का विवरण देखें',
  'profile.displayName': 'प्रदर्शित नाम',
  'profile.email': 'ईमेल',
  'profile.phone': 'फ़ोन',
  'profile.emailCannotChange': 'ईमेल बदला नहीं जा सकता',
  'profile.phoneCannotChange': 'फ़ोन बदला नहीं जा सकता',
  'profile.dangerZone': 'खतरनाक क्षेत्र',
  'profile.irreversible': 'अपरिवर्तनीय क्रियाएँ',
  'profile.signOut': 'साइन आउट',
  'profile.accountInfo': 'खाता जानकारी',
  'profile.readOnly': 'केवल-पढ़ने योग्य खाता विवरण',
  'profile.userId': 'उपयोगकर्ता आईडी',
  'profile.memberSince': 'सदस्य बने',
  'profile.phoneVerified': 'फ़ोन सत्यापित',
  'profile.notVerified': 'सत्यापित नहीं',
  'profile.notAvailable': 'उपलब्ध नहीं',
  'profile.invalidDate': 'अमान्य तिथि',
  'profile.unableToLoad': 'प्रोफ़ाइल लोड नहीं हो सकी',
  'profile.tryAgain': 'कृपया फिर कोशिश करें या',
  'profile.signIn': 'साइन इन करें',
  'profile.language': 'भाषा',
  'profile.languageDesc': 'चुनें HisabNaki कैसे दिखे',
  'profile.english': 'English',
  'profile.hindi': 'हिंदी',
};

const DICTS: Record<AppLanguage, Dict> = { en: EN, hi: HI };
const STORAGE_KEY = 'hisabnaki.language';

type LanguageContextValue = {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('en');

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'hi') setLanguageState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === 'hi' ? 'hi' : 'en';
  }, [language]);

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    window.localStorage.setItem(STORAGE_KEY, lang);
  };

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    t: (key: string) => DICTS[language][key] ?? EN[key] ?? key,
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
