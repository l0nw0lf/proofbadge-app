export function Backdrop() {
  return (
    <>
<div className="aurora"><i></i><i></i><i></i></div><div className="grid"></div>
<nav className="w"><span>◈ ProofBadge</span><span><a href="#demo">Demo</a><a href="#live">Live check</a><a href="#how">How it works</a><a href="#status">Project status</a></span></nav>
    </>
  );
}

export function InfoSections() {
  return (
    <>
<section className="w" id="how"><span className="tag">THE INTENDED FLOW</span><h2>Four steps</h2><div className="four">
<div className="panel"><div className="n">01</div><b>Connect</b><p className="m">Connect a wallet and sign a free message.</p></div><div className="panel"><div className="n">02</div><b>Sign in</b><p className="m">Sign in on GitHub so the app knows which account is yours.</p></div><div className="panel"><div className="n">03</div><b>Prove</b><p className="m">A Primus attestor checks your public profile. No extension needed.</p></div><div className="panel"><div className="n">04</div><b>Check</b><p className="m">A badge appears only if the app&apos;s checks pass.</p></div></div></section>
<section className="w" id="status"><span className="tag">PROJECT STATUS</span><h2>Work in progress, in the open</h2><div className="two"><div className="panel"><b className="n">Done</b><p>Website deployed. App code written with AI help. GitHub sign-in and server proof code added.</p></div><div className="panel"><b style={{ color: '#ffd166' }}>Still to test</b><p>Tested with one account so far: wallet link, GitHub sign-in, a real proof and a badge. More accounts and edge cases still need testing.</p></div></div></section>
    </>
  );
}
