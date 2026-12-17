import Link from "next/link";
import { allowLocalPilot } from "@/lib/pilot-access";
export default function Home(){return <main className="main"><section className="hero"><p className="eyebrow">Atlas Genesis</p><h1 className="title">Enterprise intelligence.<br/>Governed from the core.</h1><p className="muted">Enterprise intelligence pilot. Private production access is pending identity and security qualification.</p>{allowLocalPilot(process.env.NODE_ENV,process.env.ATLAS_LOCAL_DEMO) && <p><Link className="cta" href="/dashboard">Open local Atlas pilot</Link></p>}</section></main>}
