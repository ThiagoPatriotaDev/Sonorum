import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('compact styles load after global and scope changes to intended pages',()=>{
 const entry=read('frontend/src/main.jsx'),css=read('frontend/src/styles/compact-pages.css');
 assert.ok(entry.indexOf("'./styles/global.css'")<entry.indexOf("'./styles/compact-pages.css'"));
 assert.match(css,/\.public-page > \.public-hero\s*\{\s*min-height: 0/);
 assert.match(css,/\.rooms-public-compact/);assert.doesNotMatch(css,/\.home-page/);
});
test('guest sees calendar without querying private rooms or assuming availability',()=>{
 const rooms=read('frontend/src/pages/RoomReservationsPage.jsx'),cal=read('frontend/src/components/CommunityCalendar.jsx');
 assert.match(rooms,/!user\?<><div className="rooms-guest-access"/);
 assert.match(rooms,/entries=\{demo\?entries:\[\]\} demonstration=\{demo\} locked=\{!demo\}/);
 assert.match(rooms,/if\(!user\)\{setRooms\(\[\]\)/);
 assert.match(rooms,/if\(!user\|\|!selectedRoom\|\|demo\)/);
 assert.match(cal,/onSelectSlot&&!locked&&!demonstration&&!loading&&!error/);
 assert.match(cal,/!locked&&!error&&!loading&&!entries.length/);
 assert.match(cal,/A grade abaixo não indica disponibilidade/);
});
test('compact layout excludes embedded administration',()=>{
 assert.match(read('frontend/src/pages/RoomReservationsPage.jsx'),/embedded\?"":" rooms-public-compact"/);
});
