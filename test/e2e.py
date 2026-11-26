import json, subprocess, time, os, sys, re
from playwright.sync_api import sync_playwright
os.makedirs('shots', exist_ok=True)
DATA = '/tmp/bw-e2e.json'
if os.path.exists(DATA): os.remove(DATA)
srv = subprocess.Popen(['node', 'server.js'], env={**os.environ, 'PORT': '3123', 'DATA_FILE': DATA}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
time.sleep(1.2)
URL = 'http://localhost:3123/'
report = []
def ok(cond, msg):
    report.append(('PASS' if cond else 'FAIL') + ' ' + msg); print(report[-1]); sys.stdout.flush()
def st(page): return page.evaluate('window.__bw.state')
def solution():
    time.sleep(0.7); return json.load(open(DATA))[0]['solution']
try:
  with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
    A = br.new_context(viewport={'width': 1440, 'height': 860}).new_page()
    B = br.new_context(viewport={'width': 1440, 'height': 860}).new_page()
    for pg in (A, B):
        pg.route(re.compile(r'fonts\.(googleapis|gstatic)'), lambda r: r.abort())
        pg.on('pageerror', lambda e: print('PAGE ERROR', e))
    A.goto(URL, wait_until='domcontentloaded')
    A.screenshot(path='shots/01-home.png')
    A.fill('#createName', 'Thi'); A.select_option('#createCount', '2'); A.click('#createBtn')
    A.wait_for_selector('#lobby:not(.hidden)')
    link = A.input_value('#inviteLink'); ok('?room=' in link, 'invite link generated: ' + link)
    B.goto(link, wait_until='domcontentloaded')
    B.wait_for_selector('#inviteJoin:not(.hidden)')
    ok(B.is_visible('#inviteName') and not B.is_visible('#joinCode'), 'invite link opens straight into the room; only the name is asked')
    B.fill('#inviteName', 'Gui'); B.click('#inviteBtn')
    B.wait_for_selector('#lobby:not(.hidden)')
    A.wait_for_function("document.querySelectorAll('#lobbyPlayers li:not(.empty)').length==2")
    ok(not A.is_disabled('#startBtn'), 'host sees both names and can start'); A.screenshot(path='shots/02-lobby.png')
    ok(B.is_hidden('#startBtn'), 'guest cannot start the game')
    A.click('#startBtn')
    for pg in (A, B): pg.wait_for_selector('#game:not(.hidden)')
    time.sleep(0.5)
    sA, sB = st(A), st(B)
    ok(sA['turn']['playerId'] == sB['turn']['playerId'], 'both screens agree whose turn it is')
    ok('solution' not in json.dumps(sA) and 'solution' not in json.dumps(sB), 'solution never sent to browsers during play')
    ok(abs(sA['turn']['endsAt'] - sB['turn']['endsAt']) == 0, 'timer end time identical on both screens')
    pages = {sA['me']['id']: A, sB['me']['id']: B}
    names = {sA['me']['id']: 'Thi', sB['me']['id']: 'Gui'}
    def cur(): s = st(A); return pages[s['turn']['playerId']], pages[[i for i in pages if i != s['turn']['playerId']][0]]
    P1, P2 = cur()
    ok(P2.is_disabled('#rollBtn') and P2.is_disabled('#moveInput'), 'non-active player cannot roll or move')
    P1.screenshot(path='shots/03-game-start.png')
    P1.click('#rollBtn'); time.sleep(1.6)
    dice = st(P1)['turn']['dice']; ok(st(P2)['turn']['dice'] == dice and 1 <= dice <= 6, f'both see the same dice roll ({dice})')
    P2.screenshot(path='shots/04-dice-other-screen.png')
    ok(P1.is_disabled('#rollBtn'), 'only one roll per turn')
    def move(pg, text):
        before = st(pg)['turn']['movesLeft']
        pg.fill('#moveInput', text); pg.click('#moveBtn'); time.sleep(0.5)
        return pg.inner_text('#feedback'), before, st(pg)['turn']['movesLeft']
    fb, b, a = move(P1, 'I want go left'); ok('after "want"' in fb and a == b, f'"I want go left" -> hint, moves kept ({b}->{a}): {fb}')
    fb, b, a = move(P1, 'I want to go'); ok('Where would you like to go' in fb and a == b, f'"I want to go" -> {fb}')
    fb, b, a = move(P1, 'I want to go to the hospital pela direita'); ok('English' in fb and a == b, f'Portuguese direction -> {fb}')
    fb, b, a = move(P1, 'Move 9 spaces up'); ok('only have' in fb and a == b, f'too many spaces -> {fb}')
    pos0 = [x for x in st(P2)['players'] if x['id'] == st(P1)['me']['id']][0]['pos']
    fb, b, a = move(P1, 'I’ll go up.'); ok(a == b - 1, f'"I’ll go up." moved 1: {fb}')
    time.sleep(0.6)
    pos1 = [x for x in st(P2)['players'] if x['id'] == st(P1)['me']['id']][0]['pos']
    ok(pos1 != pos0, f'other screen sees the pawn move {pos0} -> {pos1}')
    P1.screenshot(path='shots/05-after-move.png')
    if a > 0:
        fb, b2, a2 = move(P1, "I'd like to go to the cinema by taking the path on the right.")
        ok(a2 < b2 or 'wall' in fb, f'destination + path sentence: {fb}')
    P1.click('#endBtn'); time.sleep(0.6)
    ok(st(P2)['turn']['playerId'] == st(P2)['me']['id'], 'End turn passes to the other player')
    # chat from the non-active player
    P1.fill('#chatInput', 'Good luck, Gui!'); P1.press('#chatInput', 'Enter'); time.sleep(0.5)
    ok('Good luck, Gui!' in P2.inner_text('#chat'), 'chat message appears on the other screen in real time')
    ok(st(P1)['turn']['movesLeft'] == 0 and P1.input_value('#moveInput') == '', 'Enter in chat only sends the chat message')
    # notes + refresh
    P2.fill('#notes', 'I think the Chef is suspicious.'); time.sleep(1.0)
    before = st(P2)['me']['id']
    P2.reload(wait_until='domcontentloaded'); P2.wait_for_selector('#game:not(.hidden)'); time.sleep(0.8)
    ok(st(P2)['me']['id'] == before and P2.input_value('#notes') == 'I think the Chef is suspicious.', 'after refresh: same pawn and same notes')
    # play turns until someone enters the solution place
    sol = solution(); place = sol['place']
    PLACE_EN = {'hospital':'hospital','museum':'museum','library':'library','hotel':'hotel','station':'train station','theater':'theater','cinema':'cinema'}
    SUS = ['doctor','photographer','chef','actor','journalist','pianist']; WEA = ['candlestick','rope','wrench','dagger','revolver','trophy']
    wrong_s = [s for s in SUS if s != sol['suspect']][0]
    phrasings = ['I want to go to the {p}.', "I'd like to go to the {p}", "Let's go to the {p}", 'I will go to the {p}', 'I am going to the {p}']
    did_wrong_guess = False; won = False
    for turn in range(40):
        P, O = cur()
        if st(P)['phase'] == 'won': won = True; break
        me = [x for x in st(P)['players'] if x['id'] == st(P)['me']['id']][0]
        P.click('#rollBtn'); time.sleep(1.5)
        if me['pos'].get('room') == place:
            fb, _, _ = move(P, 'I want to go down')
            if 'wall' in fb: fb, _, _ = move(P, 'I want to go to the right')
            if 'wall' in fb: fb, _, _ = move(P, 'I want to go up')
            if 'wall' in fb: fb, _, _ = move(P, 'I want to go left')
        if st(P)['turn']['movesLeft'] > 0:
            fb, _, _ = move(P, phrasings[turn % len(phrasings)].format(p=PLACE_EN[place]))
        time.sleep(0.4 + 0.25 * 6)
        t = st(P)['turn']
        if t['enteredRoom'] == place:
            ok(not P.is_disabled('#guessBtn'), f'entered the {place}: "Make a guess" enabled')
            P.click('#guessBtn')
            if not did_wrong_guess:
                P.fill('#guessInput', f'I think the murder is the {wrong_s}'); P.click('#guessForm button'); time.sleep(0.4)
                ok('What do we call the person' in P.inner_text('#feedback') and not st(P)['turn']['guessed'], 'vocab hint for "murder", guess not used')
                P.fill('#guessInput', f'I think it was the {wrong_s} in the {PLACE_EN[place]} with the {sol["weapon"] if sol["weapon"]!="revolver" else "gun"}')
                P.click('#guessForm button'); time.sleep(0.8)
                ms = st(P)['me']['marks']
                ok(ms['suspects'].get(wrong_s) == 'no' and ms['weapons'].get(sol['weapon']) == 'yes' and ms['places'].get(place) == 'yes', f'private marks: {wrong_s} ✗, {place} ✓, {sol["weapon"]} ✓')
                ok(P.get_attribute(f'#card-s-{wrong_s}', 'class').count('no') == 1 and 'yes' in P.get_attribute(f'#card-w-{sol["weapon"]}', 'class'), 'gallery cards show ✗ / ✓ on the guesser screen')
                P.screenshot(path='shots/06-private-feedback.png')
                ocls = O.get_attribute(f'#card-s-{wrong_s}', 'class'); omarks = st(O)['me']['marks']
                ok('no' not in ocls and not omarks['suspects'], 'the OTHER player sees no marks at all')
                logtxt = O.inner_text('#log')
                ok('made a guess at the' in logtxt and wrong_s not in logtxt.lower().split('made a guess')[-1] and 'I think' not in logtxt, 'public log only shows a neutral message')
                O.screenshot(path='shots/07-other-player-neutral.png')
                ok(st(O)['turn']['playerId'] == st(O)['me']['id'], 'valid guess ends the turn')
                did_wrong_guess = True
            else:
                P.fill('#guessInput', f'I think the murderer is the {sol["suspect"]}, the crime happened in the {PLACE_EN[place]}, and the weapon was the {sol["weapon"]}.')
                P.click('#guessForm button'); time.sleep(1.2)
                won = True; break
        else:
            P.click('#endBtn'); time.sleep(0.5)
    ok(won, 'someone solved the case')
    time.sleep(2.6)
    wa, wb = A.inner_text('#vTitle'), B.inner_text('#vTitle')
    ok(wa == wb and wa.endswith('WINS!') and A.is_visible('#victory') and B.is_visible('#victory'), f'victory on BOTH screens: "{wa}" / "{wb}"')
    A.screenshot(path='shots/08-victory-host.png'); B.screenshot(path='shots/09-victory-guest.png')
    ok(A.is_visible('#againBtn') and not B.is_visible('#againBtn'), 'Play again shown to host')
    A.click('#againBtn'); time.sleep(1.0)
    sa, sb = st(A), st(B)
    ok(sa['phase'] == 'playing' and sa['round'] == 2 and not sa['me']['marks']['suspects'] and not sb['me']['marks']['suspects'] and B.is_hidden('#victory'), 'Play again: new round, clean case files, same room')
    B.screenshot(path='shots/10-new-game.png')
    br.close()
finally:
    srv.terminate()
print('\n'.join(report)); print('FAILS:', sum(1 for r in report if r.startswith('FAIL')))
