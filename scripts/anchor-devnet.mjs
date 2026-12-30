// Local-only, explicitly opted-in Devnet memo transaction. No transfer instruction.
// The wallet keypair is read locally and never sent to our website or printed.
import fs from 'node:fs/promises';
import {makeSnapshot} from './snapshot.mjs';
const archive=JSON.parse(await fs.readFile(new URL('../data/archive.json',import.meta.url),'utf8'));
const {proof}=makeSnapshot(archive);
console.log('Archive memo:',proof.memo);
if(!process.argv.includes('--submit-devnet')){
 console.log('Dry run only. No transaction signed or sent. To anchor on Devnet, provide a funded Devnet-only keypair and explicitly pass --submit-devnet.');
 process.exit(0);
}
if(!process.env.SOLANA_DEVNET_KEYPAIR){console.error('Set SOLANA_DEVNET_KEYPAIR to the local JSON keypair file path.');process.exit(1)}
try{
 const {Connection, Keypair, PublicKey, Transaction, TransactionInstruction, sendAndConfirmTransaction}=await import('@solana/web3.js');
 const bytes=JSON.parse(await fs.readFile(process.env.SOLANA_DEVNET_KEYPAIR,'utf8'));
 if(!Array.isArray(bytes)||bytes.length!==64||bytes.some(x=>!Number.isInteger(x)||x<0||x>255))throw Error('invalid keypair');
 const payer=Keypair.fromSecretKey(Uint8Array.from(bytes));
 const connection=new Connection('https://api.devnet.solana.com','finalized');
 const memo=new TransactionInstruction({
  programId:new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr'),
  keys:[{pubkey:payer.publicKey,isSigner:true,isWritable:false}],
  data:Buffer.from(proof.memo,'utf8')
 });
 const tx=new Transaction().add(memo);
 tx.feePayer=payer.publicKey;
 const signature=await sendAndConfirmTransaction(connection,tx,[payer],{commitment:'finalized'});
 console.log('Finalized Devnet signature:',signature);
 console.log('Signer public address:',payer.publicKey.toBase58());
 console.log('Open https://explorer.solana.com/tx/'+signature+'?cluster=devnet');
 console.log('Paste the signature and optional signer address in Verify Archive.');
}catch{
 console.error('Devnet anchoring failed. Verify the optional SDK is installed, the keypair is valid, and your Devnet wallet has test SOL for fees. No private key details were printed. Check your wallet history before retrying.');
 process.exitCode=1;
}
