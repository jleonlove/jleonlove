import type {DurableAuthorityStore,AuthorityReservation} from './durable-action-authority';
// Inject a trusted autocommit PostgreSQL client; query must resolve only after commit.
export interface AuthoritySqlClient {
 query(sql:string,params:unknown[]):Promise<{rowCount:number|null}>;
}
export class PostgresAuthorityStore implements DurableAuthorityStore {
 constructor(private readonly db:AuthoritySqlClient){}
 async reserveOnce(r:AuthorityReservation):Promise<boolean>{
  const result=await this.db.query(
   'INSERT INTO atlas_authority_nonce (issuer_id, nonce, authorization_digest, expires_at_ms) SELECT $1, $2, $3, $4::bigint WHERE $4::bigint > floor(extract(epoch from clock_timestamp()) * 1000)::bigint ON CONFLICT (issuer_id, nonce) DO NOTHING',
   [r.issuerId,r.nonce,r.authorizationDigest,r.expiresAt]);
  return result.rowCount===1;
 }
}
