// Not a part of the adapter: it shows how any server script can write to a phone, with the public exports of
// `bnana-phone-data`. A job or a shop does the same, and needs no adapter for it.

import { getCharacterId } from '../identity';
import { onConsole, toCount } from '../lib/console';
import { getData } from '../lib/data';

export function startMail(this: void): void {
  onConsole('demo_mail', '<player id>', ([id]) => {
    const characterId = getCharacterId(toCount(id) ?? 0);
    if (characterId === undefined) return undefined;

    const sent = getData().sendMail(characterId, {
      sender: 'Extra Hands',
      icon: 'briefcase',
      color: 'orange',
      subject: 'Somebody with a van?',
      text: 'We have a sofa and no plan. Call Ivo if you can help tonight.',
      details: [{ label: 'Pay', value: '$90' }],
      action: { type: 'save-contact', name: 'Ivo', number: '555-0119' }
    });
    return sent.ok ? `Player ${id} got a mail.` : `The mail was refused: ${sent.error}`;
  });
}
