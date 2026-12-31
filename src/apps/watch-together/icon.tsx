import type { SVGProps } from "react";

const TILE =
  "M924 512C924 558 924 620 924 650C923 681 923 682 923 694C922 707 922 717 921 726C920 736 919 744 918 752C917 760 916 767 915 774C914 780 913 787 911 793C910 799 908 804 906 809C905 815 903 820 901 824C899 829 897 833 895 838C892 842 890 846 888 850C885 854 882 857 880 861C877 864 874 868 871 871C868 874 864 877 861 880C857 882 854 885 850 888C846 890 842 892 838 895C833 897 829 899 824 901C820 903 815 905 809 906C804 908 799 910 793 911C787 913 780 914 774 915C767 916 760 917 752 918C744 919 736 920 726 921C717 922 707 922 694 923C682 923 681 923 650 924C620 924 558 924 512 924C466 924 404 924 374 924C343 923 342 923 330 923C317 922 307 922 298 921C288 920 280 919 272 918C264 917 257 916 250 915C244 914 237 913 231 911C225 910 220 908 215 906C209 905 204 903 200 901C195 899 191 897 186 895C182 892 178 890 174 888C170 885 167 882 163 880C160 877 156 874 153 871C150 868 147 864 144 861C142 857 139 854 136 850C134 846 132 842 129 838C127 833 125 829 123 824C121 820 119 815 118 809C116 804 114 799 113 793C111 787 110 780 109 774C108 767 107 760 106 752C105 744 104 736 103 726C102 717 102 707 101 694C101 682 101 681 100 650C100 620 100 558 100 512C100 466 100 404 100 374C101 343 101 342 101 330C102 317 102 307 103 298C104 288 105 280 106 272C107 264 108 257 109 250C110 244 111 237 113 231C114 225 116 220 118 215C119 209 121 204 123 200C125 195 127 191 129 186C132 182 134 178 136 174C139 170 142 167 144 163C147 160 150 156 153 153C156 150 160 147 163 144C167 142 170 139 174 136C178 134 182 132 186 129C191 127 195 125 200 123C204 121 209 119 215 118C220 116 225 114 231 113C237 111 244 110 250 109C257 108 264 107 272 106C280 105 288 104 298 103C307 102 317 102 330 101C342 101 343 101 374 100C404 100 466 100 512 100C558 100 620 100 650 100C681 101 682 101 694 101C707 102 717 102 726 103C736 104 744 105 752 106C760 107 767 108 774 109C780 110 787 111 793 113C799 114 804 116 809 118C815 119 820 121 824 123C829 125 833 127 838 129C842 132 846 134 850 136C854 139 857 142 861 144C864 147 868 150 871 153C874 156 877 160 880 163C882 167 885 170 888 174C890 178 892 182 895 186C897 191 899 195 901 200C903 204 905 209 906 215C908 220 910 225 911 231C913 237 914 244 915 250C916 257 917 264 918 272C919 280 920 288 921 298C922 307 922 317 923 330C923 342 923 343 924 374C924 404 924 466 924 512Z";

/** A couch at night, lit by the screen in front of it. */
export default function WatchTogetherIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <defs>
        <linearGradient id="watch-together-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2a6b" />
          <stop offset="1" stopColor="#141029" />
        </linearGradient>
        <radialGradient id="watch-together-glow" cx="0.5" cy="0" r="0.8">
          <stop offset="0" stopColor="#8fd8ff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#8fd8ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="watch-together-screen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#a9dcff" />
        </linearGradient>
        <linearGradient id="watch-together-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff9466" />
          <stop offset="1" stopColor="#d9482b" />
        </linearGradient>
        <linearGradient id="watch-together-seat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb08a" />
          <stop offset="1" stopColor="#e8603c" />
        </linearGradient>
        <linearGradient id="watch-together-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="watch-together-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
        </linearGradient>
        <filter id="watch-together-drop" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000000" floodOpacity="0.35" />
        </filter>
      </defs>
      {/* Drawn on a 1024 grid. */}
      <g transform="scale(0.0234375)">
        <path d={TILE} fill="url(#watch-together-bg)" filter="url(#watch-together-drop)" />
        <path d="M292 330h440l150 470H142z" fill="url(#watch-together-glow)" />
        <rect x="292" y="190" width="440" height="220" rx="44" fill="url(#watch-together-screen)" filter="url(#watch-together-drop)" />
        <path d="M478 252c0-17 19-28 33-18l74 49c13 9 13 28 0 37l-74 49c-14 10-33-1-33-18z" fill="#2b2160" />
        <rect x="236" y="486" width="552" height="250" rx="96" fill="url(#watch-together-back)" filter="url(#watch-together-drop)" />
        <rect x="150" y="580" width="150" height="222" rx="72" fill="url(#watch-together-seat)" filter="url(#watch-together-drop)" />
        <rect x="724" y="580" width="150" height="222" rx="72" fill="url(#watch-together-seat)" filter="url(#watch-together-drop)" />
        <rect x="262" y="662" width="246" height="124" rx="48" fill="url(#watch-together-seat)" filter="url(#watch-together-drop)" />
        <rect x="516" y="662" width="246" height="124" rx="48" fill="url(#watch-together-seat)" filter="url(#watch-together-drop)" />
        <rect x="236" y="800" width="48" height="46" rx="18" fill="#2b1a1a" />
        <rect x="740" y="800" width="48" height="46" rx="18" fill="#2b1a1a" />
        <path d={TILE} fill="url(#watch-together-sheen)" />
        <path d={TILE} stroke="url(#watch-together-rim)" strokeWidth="5" />
      </g>
    </svg>
  );
}
