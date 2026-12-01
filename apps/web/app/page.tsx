import Demo from '@/components/Demo';
import Hero from '@/components/Hero';
import { Backdrop, InfoSections } from '@/components/InfoSections';
import LiveCheck from '@/components/LiveCheck';

export default function Page() {
  return (
    <>
      <Backdrop />
      <Hero />
      <main>
        <Demo />
        <section className="w" id="live">
          <span className="tag">LIVE VERIFICATION · EXPERIMENTAL</span>
          <h2>Try the real flow</h2>
          <p className="m">Still in testing. ProofBadge covers the Base Sepolia test fee, so your wallet only signs a free message.</p>
          <LiveCheck />
        </section>
        <InfoSections />
      </main>
      <footer className="w">Independent project, not an official Primus product. ProofBadge&apos;s server checks your GitHub sign-in and the proof result, so you are trusting that server to link the account to your wallet.</footer>
    </>
  );
}
