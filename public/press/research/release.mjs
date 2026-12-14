// Pure transactions: use only an eligible, immutable material snapshot.
export function freezeRecord(c,s){if(!c||c.released||!s||!(c.version==="matter-cure-009-studio"?s.model===c.version&&s.ready===true:s.f===1))return null;return c.demoldSnapshot?c:{...c,demoldSnapshot:JSON.parse(JSON.stringify(s))}}
export function completeRelease(c,now){if(!c||c.released||!c.demoldSnapshot)return null;const {demoldSnapshot,...record}=c;if(!freezeRecord(record,demoldSnapshot)||!Number.isFinite(now)||now<c.started)return null;return {...record,released:now,finalState:demoldSnapshot}}
