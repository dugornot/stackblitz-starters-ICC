import React, { useEffect, useState } from 'react';

const demoSteps = [
  {
    persona: 'IFC',
    screen: 'Command',
    text: 'This is the full facility. Every dollar is tied to traceable cocoa.',
  },
  {
    persona: 'IFC',
    screen: 'Eligibility',
    text: 'Each batch is traceable to a farmer and GPS location.',
  },
  {
    persona: 'BANK',
    screen: 'Credit',
    text: 'The bank only finances eligible CTOR-backed cocoa.',
  },
  {
    persona: 'LBC',
    screen: 'Payments',
    text: 'Funds go directly to farmers — never to the LBC.',
  },
  {
    persona: 'SBP',
    screen: 'Exceptions',
    text: 'The system detects fraud, failures, and misuse instantly.',
  },
  {
    persona: 'BANK',
    screen: 'Reconcile',
    text: 'We verify that funds actually reached farmers.',
  },
  {
    persona: 'IFC',
    screen: 'Shipment',
    text: 'Compliance checks ensure export eligibility.',
  },
  {
    persona: 'SBP',
    screen: 'Repayment',
    text: 'We trace repayment back to the original farmer payment.',
  },
];

export default function AlphaGuidedDemo() {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(false);

  useEffect(() => {
    if (!auto) return;
    const i = setInterval(() => {
      setStep((s) => (s + 1) % demoSteps.length);
    }, 3000);
    return () => clearInterval(i);
  }, [auto]);

  const current = demoSteps[step];

  return (
    <div className="h-screen bg-black text-white flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex justify-between">
        <div>
          <div className="text-xs text-white/40">
            SBP DIGITAL AUDIT PROTOCOL
          </div>
          <div className="text-xl font-semibold">ALPHA Guided Demo</div>
        </div>

        <button
          onClick={() => setAuto(!auto)}
          className="px-4 py-2 bg-white text-black rounded"
        >
          {auto ? 'Stop' : 'Auto Demo'}
        </button>
      </div>

      {/* Main */}
      <div className="flex-1 flex items-center justify-center relative">
        {/* Placeholder screen */}
        <div className="text-center">
          <div className="text-sm text-white/40">Persona</div>
          <div className="text-2xl mb-4">{current.persona}</div>

          <div className="text-sm text-white/40">Screen</div>
          <div className="text-3xl font-bold">{current.screen}</div>
        </div>

        {/* Guided prompt overlay */}
        <div className="absolute bottom-10 bg-white text-black px-6 py-4 rounded-xl shadow-lg max-w-md">
          <div className="text-xs mb-1">Step {step + 1}</div>
          <div className="text-sm">{current.text}</div>

          <div className="flex gap-2 mt-3">
            <button onClick={() => setStep(Math.max(0, step - 1))}>Back</button>
            <button onClick={() => setStep((step + 1) % demoSteps.length)}>
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
