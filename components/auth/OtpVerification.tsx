'use client';

import React, { useState, useEffect, useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '../../lib/supabase/client';
import { KeyRound, ArrowLeft, RefreshCw, AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';

interface OtpVerificationProps {
  email: string;
  onSuccess: (user: User) => void;
  onBack: () => void;
}

export function OtpVerification({ email, onSuccess, onBack }: OtpVerificationProps) {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [infoMessage, setInfoMessage] = useState<string | null>(
    `Enviamos um código de 6 dígitos para ${email}. Verifique sua caixa de entrada e spam.`
  );

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const supabase = useRef(createClient()).current;

  // Auto-focus first input box
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Countdown timer for resend
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  const handleDigitChange = (index: number, value: string) => {
    // Only accept numeric input
    const cleanVal = value.replace(/\D/g, '');

    // Handle multi-character paste in a single box
    if (cleanVal.length > 1) {
      handlePaste(cleanVal);
      return;
    }

    const newDigits = [...digits];
    newDigits[index] = cleanVal;
    setDigits(newDigits);
    setError(null);

    // If character entered, move to next input
    if (cleanVal && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // If all digits filled, auto-submit
    if (cleanVal && index === 5 && newDigits.every((d) => d !== '')) {
      const code = newDigits.join('');
      submitOtp(code);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      // Move to previous box on backspace if current is empty
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (pastedText: string) => {
    const numericChars = pastedText.replace(/\D/g, '').slice(0, 6);
    if (!numericChars) return;

    const newDigits = [...digits];
    for (let i = 0; i < 6; i++) {
      newDigits[i] = numericChars[i] || '';
    }
    setDigits(newDigits);
    setError(null);

    // Focus last filled or next empty
    const nextIdx = Math.min(numericChars.length, 5);
    inputRefs.current[nextIdx]?.focus();

    if (numericChars.length === 6) {
      submitOtp(numericChars);
    }
  };

  const submitOtp = async (tokenCode?: string) => {
    const code = tokenCode || digits.join('');
    if (code.length !== 6) {
      setError('Por favor, digite todos os 6 dígitos do código.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: code,
        type: 'email',
      });

      if (verifyError) {
        if (verifyError.message.includes('expired') || verifyError.message.includes('Token has expired')) {
          setError('O código digitado expirou. Clique em reenviar para obter um novo.');
        } else if (verifyError.message.includes('invalid') || verifyError.message.includes('Invalid token')) {
          setError('Código incorreto. Confira os 6 dígitos e tente novamente.');
        } else if (verifyError.message.toLowerCase().includes('rate limit')) {
          setError('Muitas tentativas consecutivas. Aguarde 1 minuto antes de tentar novamente.');
        } else {
          setError(verifyError.message || 'Código de verificação inválido.');
        }
        setLoading(false);
        return;
      }

      if (data?.user) {
        onSuccess(data.user);
      } else {
        // Fallback check user
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();
        if (currentUser) {
          onSuccess(currentUser);
        } else {
          setError('Sessão não identificada. Tente reenviar o código.');
        }
      }
    } catch {
      setError('Erro ao validar o código. Verifique sua conexão e tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || resending) return;

    setResending(true);
    setError(null);

    try {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
      });

      if (otpError) {
        setError(`Falha ao reenviar código: ${otpError.message}`);
      } else {
        setResendCooldown(60);
        setInfoMessage('Novo código enviado com sucesso! Verifique sua caixa de entrada.');
        setDigits(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch {
      setError('Não foi possível reenviar o código no momento.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="space-y-6 text-[#1A1917]">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-[#D29F96]/40 text-[#9B2915] mx-auto flex items-center justify-center">
          <KeyRound className="w-6 h-6 text-[#9B2915]" />
        </div>
        <h3 className="text-xl font-extrabold text-[#524F4A]">
          Verificação do Código OTP
        </h3>
        <p className="text-xs text-[#524F4A] max-w-sm mx-auto">
          Digite o código de 6 dígitos enviado para{' '}
          <strong className="text-[#1A1917] font-mono">{email}</strong>
        </p>
      </div>

      {infoMessage && !error && (
        <div className="p-3.5 rounded-[10px] bg-[#F4F0E8] border border-[#ACA69B] text-xs text-[#524F4A] flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#9B2915] shrink-0 mt-0.5" />
          <span>{infoMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-[10px] bg-[#9B2915]/10 border border-[#9B2915] text-xs text-[#9B2915] flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 text-[#9B2915] shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* 6 Digit Input Boxes */}
      <div className="space-y-2">
        <label className="block text-center text-xs font-bold text-[#524F4A]">
          Código de 6 Dígitos
        </label>
        <div className="flex items-center justify-center gap-2 sm:gap-3">
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleDigitChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={(e) => {
                e.preventDefault();
                handlePaste(e.clipboardData.getData('text'));
              }}
              disabled={loading}
              className={`w-11 h-13 sm:w-12 sm:h-14 text-center text-xl sm:text-2xl font-black rounded-[10px] border transition-all ${
                digit
                  ? 'border-[#9B2915] bg-[#D29F96]/25 text-[#1A1917]'
                  : 'border-[#ACA69B] bg-white text-[#1A1917]'
              } focus:outline-none focus:border-[#9B2915] disabled:opacity-50`}
            />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => submitOtp()}
          disabled={loading || digits.some((d) => !d)}
          className="w-full py-3 rounded-[10px] bg-[#D29F96] hover:bg-[#C98B81] active:bg-[#BE7467] text-black text-sm font-bold shadow-coletivo-btn transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ShieldCheck className="w-4 h-4" />
          {loading ? 'Verificando Código...' : 'Confirmar e Prosseguir'}
        </button>

        <div className="flex items-center justify-between text-xs pt-1">
          <button
            type="button"
            onClick={onBack}
            disabled={loading}
            className="text-[#524F4A] hover:text-[#1A1917] flex items-center gap-1 font-medium transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Alterar e-mail
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={resendCooldown > 0 || resending || loading}
            className="text-[#9B2915] hover:underline font-bold disabled:text-[#ACA69B] disabled:no-underline flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${resending ? 'animate-spin' : ''}`} />
            {resendCooldown > 0 ? `Reenviar código em ${resendCooldown}s` : 'Reenviar código agora'}
          </button>
        </div>
      </div>
    </div>
  );
}
