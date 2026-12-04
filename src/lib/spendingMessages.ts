import { formatCurrency, isValidWithdrawal, type Currency } from './atm';

export const spendingMessageTiers = [
  {
    id: 'small-treats',
    maxAmount: 10,
    templates: [
      '{name}, turn {total} into a coffee and a very brief main-character moment.',
      'Put {total} toward a pastry, {name}. Flaky plans deserve flaky snacks.',
      '{name}, buy a fancy pen with {total} and write down a much bigger budget.',
      'Spend {total} on a tiny plant, {name}. Finally, an investment you can water.',
      '{name}, let {total} sponsor a snack break. Your inbox can wait.',
      'Use {total} for a secondhand book, {name}. Someone else already paid for the plot twists.',
      '{name}, make {total} your emergency ice-cream fund. This feels like an emergency.',
      'Buy a postcard with {total}, {name}. Send proof that you occasionally go outside.',
      '{name}, put {total} toward colorful socks. Your ankles deserve a rebrand.',
      'Let {total} fund a bakery detour, {name}. The scenic route smells better.',
      '{name}, spend {total} on a notebook for ideas worth at least twice as much.',
      'Make {total} your popcorn contribution, {name}. Bring your own dramatic commentary.',
      '{name}, buy a little chocolate with {total}. Portfolio diversification, but delicious.',
      'Use {total} for a thrift-shop treasure, {name}. Its mysterious history is included.',
      '{name}, put {total} toward a fresh loaf. Bread is a perfectly reasonable personality.',
      'Let {total} buy some sidewalk chalk, {name}. Your masterpiece needs no subscription.',
      '{name}, spend {total} on a silly sticker. Your laptop has been too professional.',
      'Use {total} for a small bunch of flowers, {name}. No special occasion required.',
      '{name}, take {total} to a flea market. Return with an object and a backstory.',
      'Put {total} toward a reusable mug, {name}. Give your coffee a permanent address.',
    ],
  },
  {
    id: 'dinner-plans',
    maxAmount: 100,
    templates: [
      '{name}, take {total} out for pizza. Your imaginary accountant gets a slice.',
      'Use {total} for dinner with a friend, {name}. Order a story worth retelling.',
      '{name}, turn {total} into a picnic. The restaurant ceiling is now the sky.',
      'Put {total} toward a cinema night, {name}. Budget separately for loud opinions.',
      '{name}, book a pottery class with {total}. Make a bowl with excellent intentions.',
      'Let {total} fund a board-game evening, {name}. Friendship terms may apply.',
      '{name}, try a new recipe with {total}. The smoke alarm is not a cooking timer.',
      'Take {total} to a museum gift shop, {name}. Culture looks good on a tote bag.',
      '{name}, put {total} toward a local gig. Your playlist deserves a field trip.',
      'Use {total} for brunch, {name}. Breakfast with a publicist.',
      '{name}, let {total} sponsor a tiny dinner party with unnecessarily dramatic menus.',
      'Spend {total} on art supplies, {name}. Talent is not a checkout requirement.',
      '{name}, put {total} toward a cooking class. Finally, homework you can eat.',
      'Make {total} your bookshop budget, {name}. Your unread pile wants company.',
      '{name}, try an escape room with {total}. A meeting you are encouraged to leave.',
      'Use {total} for a fancy dessert outing, {name}. Start with the important course.',
      '{name}, take {total} bowling. Aim for the pins, not a new identity.',
      'Put {total} toward a train ride somewhere nearby, {name}. Call it a micro-adventure.',
      '{name}, let {total} buy a puzzle and snacks. A quiet evening with plot development.',
      'Spend {total} on a walking-food-tour afternoon, {name}. Research every bakery.',
    ],
  },
  {
    id: 'shopping-spree',
    maxAmount: 1000,
    templates: [
      '{name}, put {total} toward a coffee machine. Become your own overpriced cafe.',
      'Use {total} for a weekend escape, {name}. Your out-of-office reply needs practice.',
      '{name}, turn {total} into a better desk chair. Support your questionable decisions.',
      'Put {total} toward a bicycle, {name}. Your commute could use a plot twist.',
      '{name}, let {total} upgrade your headphones. Give background noise a rejection letter.',
      'Spend {total} on a hobby course, {name}. Become interesting in a new direction.',
      '{name}, put {total} toward a camera. Your lunch deserves professional documentation.',
      'Use {total} for a wonderfully impractical coat, {name}. Make entering rooms an event.',
      '{name}, let {total} improve your kitchen kit. The spatula has carried this team.',
      'Put {total} toward concert tickets, {name}. Collect memories and one overpriced T-shirt.',
      '{name}, make {total} your camping budget. Pay to sleep somewhere without your bed.',
      'Use {total} for a refurbished gadget, {name}. A second chance with a charging cable.',
      '{name}, put {total} toward a musical instrument. Your neighbors await your debut.',
      'Let {total} fund a small room makeover, {name}. Moving the lamp counts as a vision.',
      '{name}, spend {total} on a spa day. Your shoulders have been doing unpaid overtime.',
      'Put {total} toward a telescope, {name}. Expand the scope of your daydreaming.',
      '{name}, use {total} for quality walking boots. Give spontaneous adventures proper footwear.',
      'Let {total} buy a set of classes, {name}. Pottery today, mysterious talent tomorrow.',
      '{name}, put {total} toward a projector. Your living room would like top billing.',
      'Spend {total} on a memorable local getaway, {name}. Pack lightly, overdescribe everything.',
    ],
  },
  {
    id: 'luxury-mode',
    maxAmount: 10000,
    templates: [
      '{name}, put {total} toward a proper holiday. Let your calendar experience jealousy.',
      'Use {total} for a dream workstation, {name}. Same procrastination, exceptional equipment.',
      '{name}, turn {total} into a home cinema. Appoint yourself head of popcorn.',
      'Put {total} toward a custom sofa, {name}. Ambition needs somewhere comfortable to sit.',
      '{name}, let {total} fund a long-awaited adventure. The itinerary can contain blank spaces.',
      'Spend {total} on a tiny home studio, {name}. Your shower concerts are going professional.',
      '{name}, put {total} toward a beautiful garden. Become someone who discusses soil.',
      'Use {total} for a memorable train journey, {name}. Let the scenery do the scrolling.',
      '{name}, make {total} your serious photography budget. Continue taking pictures of your cat.',
      'Put {total} toward a chef-at-home evening, {name}. Someone else can locate the whisk.',
      '{name}, let {total} upgrade your sleep setup. An eight-hour luxury experience, nightly.',
      'Spend {total} on a dream workshop, {name}. Buy tools before finding things to fix.',
      '{name}, put {total} toward a spectacular celebration. Invite people, not expectations.',
      'Use {total} for a custom-made outfit, {name}. Your entrance now has a design department.',
      '{name}, let {total} sponsor a learning sabbatical. Put curiosity on the itinerary.',
      'Put {total} toward a designer reading corner, {name}. Finally, premium conditions for chapter one.',
      '{name}, use {total} for a scenic road trip. Budget generously for unplanned viewpoints.',
      'Let {total} fund an elaborate hobby setup, {name}. Beginner enthusiasm, executive equipment.',
      '{name}, put {total} toward a terrace makeover. Your plants deserve a rooftop-bar atmosphere.',
      'Spend {total} on a bucket-list experience, {name}. Make your photo captions work overtime.',
    ],
  },
  {
    id: 'island-dreams',
    maxAmount: Infinity,
    templates: [
      '{name}, put {total} toward an imaginary island. Start by naming the beach after yourself.',
      'Use {total} for a fictional castle fund, {name}. The moat is an optional extra.',
      '{name}, turn {total} into a pretend space-tourism budget. Your packing list needs gravity.',
      'Put {total} toward a fantasy vineyard, {name}. Begin with a very official-looking hat.',
      '{name}, let {total} fund a make-believe boutique hotel. Every room gets a dramatic name.',
      'Spend {total} on plans for an imaginary yacht, {name}. Practice waving from balconies first.',
      '{name}, put {total} toward a dream library. Sliding ladders are non-negotiable.',
      'Use {total} to imagine a private observatory, {name}. Give your daydreams a night shift.',
      '{name}, make {total} the opening bid on your fictional mountain retreat. Clouds not included.',
      'Put {total} toward a pretend dinosaur museum, {name}. Hire someone to say the names.',
      '{name}, let {total} launch an imaginary moon cafe. Great views, limited atmosphere.',
      'Spend {total} designing a dream treehouse village, {name}. The board meetings are in actual trees.',
      '{name}, put {total} toward an imaginary personal railway. Announce every snack stop.',
      'Use {total} to plan a fantasy aquarium, {name}. Appoint a goldfish as finance director.',
      '{name}, let {total} inspire a pretend film festival. Your holiday videos finally qualify.',
      'Put {total} toward a fictional botanical palace, {name}. Remember who has to water it.',
      '{name}, use {total} to sketch your dream theme park. The queue is part of the realism.',
      'Let {total} fund an imaginary expedition, {name}. Discover somewhere with excellent room service.',
      '{name}, put {total} toward a pretend pastry empire. Your first decree: more cinnamon.',
      'Spend {total} dreaming up a private art museum, {name}. Yes, the fridge drawings get a wing.',
    ],
  },
] as const;

export interface SpendingMessage {
  id: string;
  text: string;
}

export function generateSpendingMessage(
  name: string,
  amount: number,
  currency: Currency,
  recentMessageIds: readonly string[] = [],
  random: () => number = Math.random,
): SpendingMessage {
  const tier = spendingMessageTiers.find((candidate) => amount <= candidate.maxAmount);
  if (!tier || !isValidWithdrawal(amount)) {
    throw new RangeError('Spending advice requires a positive whole withdrawal amount.');
  }

  const messages = tier.templates.map((template, index) => ({
    id: `${tier.id}:${index}`,
    template,
  }));
  const available = messages.filter((message) => !recentMessageIds.includes(message.id));
  // If every template is in history, recycle the one that was used least recently.
  const candidates = available.length > 0
    ? available
    : [...messages].sort(
        (a, b) => recentMessageIds.lastIndexOf(a.id) - recentMessageIds.lastIndexOf(b.id),
      ).slice(0, 1);
  const selected = candidates[Math.floor(random() * candidates.length)];
  const total = formatCurrency(amount, currency);
  return {
    id: selected.id,
    text: selected.template.replace(/\{name\}|\{total\}/g, (token) =>
      token === '{name}' ? name : total,
    ),
  };
}
