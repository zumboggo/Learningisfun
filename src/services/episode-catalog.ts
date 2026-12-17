import classReleases from '@/data/supportive-class-releases.json';
const root = 'stories/shared/chinese-demos/';
const demos = [
  {
    slug: 'today-youre-the-teacher',
    title: 'Today, You’re the Teacher',
    chinese: '今天你是老师',
    series: 'Mandarin stories',
    order: 1,
    description:
      'Ten minutes before a school welcome, a teacher needs a quiet student’s help.',
  },
  {
    slug: 'a-message-from-tomorrow',
    title: 'A Message from Tomorrow',
    chinese: '来自明天的消息',
    series: 'Mandarin stories',
    order: 2,
    description:
      'A voice message sounds exactly like you. A borrowed bowl leads to a neighbor’s door. Who is trying to change tomorrow?',
  },
].map((item) => ({
  ...item,
  edition: 'first',
  cover: root + item.slug + '.webp',
}));
export const classRelease = (slug: string) =>
  classReleases.find((item) => item.slug === slug);
export const personalEpisodes = [
  ...demos,
  ...classReleases.map((item) => ({
    ...item,
    series: 'Super Supportive',
    edition: 'first',
  })),
];
export type PersonalEpisode = (typeof personalEpisodes)[number];
export const findEpisode = (slug: string) =>
  personalEpisodes.find((item) => item.slug === slug);
