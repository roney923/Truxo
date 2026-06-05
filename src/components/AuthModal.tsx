/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { UserRole, User } from '../types';
import { Mail, Phone, Lock, Eye, EyeOff, ShieldAlert, KeyRound, LogIn, Sparkles, Navigation, UserCheck } from 'lucide-react';
import { auth, createUserProfile, getUserProfile } from '../firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User) => void;
  defaultRole?: UserRole;
}

// Map frontend role to backend role in rules: customer, truck_owner, admin, investor
function mapRoleToDb(role: UserRole): string {
  if (role === 'Truck Owner') return 'truck_owner';
  if (role === 'Admin') return 'admin';
  if (role === 'Investor') return 'investor';
  return 'customer'; // Default mapper for Customer
}

// Map backend role in rules to frontend role
function mapDbRoleToFrontend(role: string): UserRole {
  if (role === 'truck_owner') return 'Truck Owner';
  if (role === 'admin') return 'Admin';
  if (role === 'investor') return 'Investor';
  return 'Customer';
}

export default function AuthModal({ isOpen, onClose, onLoginSuccess, defaultRole = 'Customer' }: AuthModalProps) {
  const [role, setRole] = useState<UserRole>(defaultRole);
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [stage, setStage] = useState<'login' | 'otp' | 'recover'>('login');
  const [alertMsg, setAlertMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setAlertMsg('');
    setIsLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const authUser = result.user;

      // Try to read profile
      let profile = await getUserProfile(authUser.uid);
      if (!profile) {
        // Create profile on-the-fly
        const dbRole = mapRoleToDb(role);
        await createUserProfile(authUser.uid, {
          name: authUser.displayName || 'Google User',
          email: authUser.email || '',
          role: dbRole
        });
        profile = {
          id: authUser.uid,
          name: authUser.displayName || 'Google User',
          email: authUser.email || '',
          role: dbRole
        };
      }

      const frontendRole = mapDbRoleToFrontend(profile.role);
      const appUser: User = {
        id: authUser.uid,
        name: profile.name,
        email: profile.email,
        phone: phoneNumber || authUser.phoneNumber || '+91 99887 76655',
        role: frontendRole,
        isVerified: true
      };

      onLoginSuccess(appUser);
      onClose();
    } catch (error: any) {
      console.error(error);
      setAlertMsg(error.message || 'Error authenticating with Google');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginOrSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertMsg('');
    setIsLoading(true);

    try {
      if (isSignUp) {
        // Create new account
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const authUser = userCredential.user;

        // Write Firestore document
        const dbRole = mapRoleToDb(role);
        await createUserProfile(authUser.uid, {
          name: name || 'Authorized User',
          email: email,
          role: dbRole
        });

        const appUser: User = {
          id: authUser.uid,
          name: name || 'Authorized User',
          email: email,
          phone: phoneNumber || '+91 99887 76655',
          role: role,
          isVerified: true
        };

        onLoginSuccess(appUser);
        onClose();
      } else {
        // Sign In
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const authUser = userCredential.user;

        // Read user profile
        let profile = await getUserProfile(authUser.uid);
        if (!profile) {
          // Fallback if no profile is found in database
          const dbRole = mapRoleToDb(role);
          await createUserProfile(authUser.uid, {
            name: authUser.displayName || email.split('@')[0],
            email: email,
            role: dbRole
          });
          profile = {
            id: authUser.uid,
            name: authUser.displayName || email.split('@')[0],
            email: email,
            role: dbRole
          };
        }

        const frontendRole = mapDbRoleToFrontend(profile.role);
        const appUser: User = {
          id: authUser.uid,
          name: profile.name,
          email: profile.email,
          phone: phoneNumber || '+91 99887 76655',
          role: frontendRole,
          isVerified: true
        };

        onLoginSuccess(appUser);
        onClose();
      }
    } catch (error: any) {
      console.error(error);
      // Clean up common firebase errors
      let niceMsg = error.message;
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        niceMsg = 'Invalid email or password combination.';
      } else if (error.code === 'auth/email-already-in-use') {
        niceMsg = 'The email address is already registered.';
      } else if (error.code === 'auth/weak-password') {
        niceMsg = 'Password must be at least 6 characters.';
      } else if (error.code === 'auth/invalid-email') {
        niceMsg = 'Invalid email address format.';
      }
      setAlertMsg(niceMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
        
        {/* Top Accent line strip */}
        <div className="h-1.5 bg-gradient-to-r from-amber-500 via-amber-300 to-amber-600" />

        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-black bg-amber-500 font-extrabold px-2.5 py-1 rounded text-sm tracking-wider">TRUXO</span>
              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Identity SaaS Gate</span>
            </div>
            <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors text-xl cursor-pointer">✕</button>
          </div>

          <div>
            <p className="text-white text-lg font-bold">
              {isSignUp ? 'Create secure account' : 'Welcome Back'}
            </p>
            <p className="text-zinc-400 text-xs mt-1">
              {isSignUp ? 'Complete registration to secure returns.' : 'Select your profile role below to preview custom SaaS dashboard perspectives instantly.'}
            </p>

            {/* Error alerts */}
            {alertMsg && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-2.5 text-xs text-red-400 my-3 flex items-start gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{alertMsg}</span>
              </div>
            )}

            {/* Role Selection Blocks */}
            <div className="grid grid-cols-2 bg-zinc-900 border border-zinc-800 p-1.5 rounded-xl gap-1.5 my-4">
              {(isSignUp
                ? (['Customer', 'Truck Owner'] as UserRole[])
                : (['Customer', 'Truck Owner', 'Admin', 'Investor'] as UserRole[])
              ).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`p-2 rounded-lg text-center transition-all text-xs font-semibold select-none flex flex-col justify-center items-center gap-1 ${
                    role === r
                      ? 'bg-amber-500 text-black shadow-md'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  <span>{r}</span>
                </button>
              ))}
            </div>

            {/* Form elements */}
            <form onSubmit={handleLoginOrSignUp} className="space-y-3">
              {isSignUp && (
                <div>
                  <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Full Name</label>
                  <div className="relative">
                    <UserCheck className="absolute left-3 top-2.5 text-zinc-600 w-4 h-4" />
                    <input
                      type="text"
                      required
                      placeholder="Rahul Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 text-white pl-10 pr-4 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 placeholder-zinc-600"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-zinc-400 text-[10px] font-semibold mb-1 uppercase tracking-wide">Work Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 text-zinc-600 w-4 h-4" />
                  <input
                    type="email"
                    required
                    placeholder={`${role?.toLowerCase() || ""}@truxo.in`}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 text-white pl-10 pr-4 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 placeholder-zinc-600"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-zinc-400 text-[10px] font-semibold uppercase tracking-wide">Password</label>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 text-zinc-600 w-4 h-4" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 text-white pl-10 pr-10 py-2 text-sm rounded-lg focus:outline-none focus:border-amber-500 placeholder-zinc-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-zinc-600 hover:text-zinc-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-semibold py-2.5 px-4 rounded-lg mt-4 transition-colors flex items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                <span>
                  {isLoading ? 'Verifying...' : isSignUp ? `Register as ${role}` : `Continue to Secure ${role} Session`}
                </span>
              </button>

              <div className="text-center mt-3">
                <button
                  type="button"
                  onClick={() => {
                    const nextSignUp = !isSignUp;
                    setIsSignUp(nextSignUp);
                    if (nextSignUp && (role === 'Admin' || role === 'Investor')) {
                      setRole('Customer');
                    }
                  }}
                  className="text-xs text-amber-500 hover:underline cursor-pointer"
                >
                  {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Create one"}
                </button>
              </div>
            </form>

            {/* Secure Google Login Button */}
            <div className="relative flex py-4 items-center">
              <div className="flex-grow border-t border-zinc-800"></div>
              <span className="flex-shrink mx-3 text-[10px] font-mono text-zinc-600 uppercase tracking-wider">Enterprise Single Sign-On</span>
              <div className="flex-grow border-t border-zinc-800"></div>
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={handleGoogleLogin}
              className="w-full bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 text-xs cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5.04c1.62 0 3.11.56 4.25 1.66l3.12-3.12C17.43 1.84 14.86 1 12 1 7.24 1 3.2 3.74 1.29 7.73l3.69 2.87C5.87 7.55 8.7 5.04 12 5.04z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.81-.07-1.59-.2-2.34H12v4.44h6.46c-.28 1.48-1.11 2.73-2.36 3.58l3.66 2.84c2.14-1.98 3.39-4.88 3.39-8.52z"
                />
                <path
                  fill="#FBBC05"
                  d="M4.98 10.6c-.25-.75-.39-1.55-.39-2.35s.14-1.6.39-2.35L1.29 5.03C.47 6.69 0 8.52 0 10.6s.47 3.91 1.29 5.57l3.69-2.87c-.25-.75-.39-1.55-.39-2.35z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.66-2.84c-1.02.68-2.33 1.09-4.27 1.09-3.3 0-6.13-2.51-7.13-5.56L1.18 15.6C3.1 19.59 7.14 23 12 23z"
                />
              </svg>
              Secure Login with Google
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
