'use client'

import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import {
  getAuth,
  onAuthStateChanged,
  signInWithCustomToken,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth'
import { signOut, useSession } from 'next-auth/react'
import { Session } from 'next-auth'
import { app, app2 } from './firebaseConfig'

interface FirebaseAuthContextType {
  firebaseUser: User | null
  firebaseUser2: User | null
  loading: boolean
  loading2: boolean
}

interface SessionWithFirebaseToken extends Session {
  firebaseToken?: string
}

const FirebaseAuthContext = createContext<FirebaseAuthContextType>({
  firebaseUser: null,
  firebaseUser2: null,
  loading: true,
  loading2: true,
})

export const useFirebaseAuth = () => useContext(FirebaseAuthContext)

export const FirebaseAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data: session, status } = useSession()
  const token = (session as SessionWithFirebaseToken | null)?.firebaseToken

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null)
  const [firebaseUser2, setFirebaseUser2] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false) // both Firebase apps reported their initial state
  const [failed, setFailed] = useState(false)

  const attemptedToken = useRef<string | null>(null)
  const loggedOutForMissingToken = useRef(false)

  // 1) Subscribe once. The listeners only record state; they never sign in.
  useEffect(() => {
    let ready1 = false
    let ready2 = false
    const check = () => {
      if (ready1 && ready2) setAuthReady(true)
    }

    const unsubscribe1 = onAuthStateChanged(getAuth(app), (user) => {
      setFirebaseUser(user)
      ready1 = true
      check()
    })
    const unsubscribe2 = onAuthStateChanged(getAuth(app2), (user) => {
      setFirebaseUser2(user)
      ready2 = true
      check()
    })

    return () => {
      unsubscribe1()
      unsubscribe2()
    }
  }, [])

  // 2) NextAuth says logged in but Firebase has no user: sign in (one attempt per token).
  useEffect(() => {
    if (!authReady || status !== 'authenticated') return

    if (!token) {
      // Logged in to NextAuth but the server could not mint a Firebase token.
      // That state is unusable, so reset it instead of bouncing between pages.
      if (!loggedOutForMissingToken.current) {
        loggedOutForMissingToken.current = true
        console.error('NextAuth session has no Firebase token, signing out')
        signOut({ callbackUrl: '/login' })
      }
      return
    }

    if (firebaseUser && firebaseUser2) return
    if (attemptedToken.current === token) return
    attemptedToken.current = token
    setFailed(false)

    Promise.all([
      firebaseUser ? null : signInWithCustomToken(getAuth(app), token),
      firebaseUser2 ? null : signInWithCustomToken(getAuth(app2), token),
    ]).catch((error) => {
      console.error('Firebase sign-in failed', error)
      setFailed(true)
      // A network blip should not log the user out; anything else means the token is bad.
      if (error?.code !== 'auth/network-request-failed') {
        signOut({ callbackUrl: '/login' })
      }
    })
  }, [authReady, status, token, firebaseUser, firebaseUser2])

  // 3) NextAuth logged out: also clear Firebase so a different account can't inherit it.
  useEffect(() => {
    if (!authReady || status !== 'unauthenticated') return
    if (firebaseUser) firebaseSignOut(getAuth(app)).catch(() => {})
    if (firebaseUser2) firebaseSignOut(getAuth(app2)).catch(() => {})
  }, [authReady, status, firebaseUser, firebaseUser2])

  // "loading" is derived (not set inside an effect), so a guard never sees a
  // gap between "auth state known" and "sign-in finished".
  const waiting = (user: User | null) =>
    status === 'authenticated' && !!token && !user && !failed
  const loading = !authReady || status === 'loading' || waiting(firebaseUser)
  const loading2 = !authReady || status === 'loading' || waiting(firebaseUser2)

  return (
    <FirebaseAuthContext.Provider value={{ firebaseUser, firebaseUser2, loading, loading2 }}>
      {children}
    </FirebaseAuthContext.Provider>
  )
}