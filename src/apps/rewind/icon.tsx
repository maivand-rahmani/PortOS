import type { SVGProps } from "react";

/** The tile outline: a continuous-corner square on the 1024 grid. */
const TILE =
  "M924 512C924 558 924 620 924 650C923 681 923 682 923 694C922 707 922 717 921 726C920 736 919 744 918 752C917 760 916 767 915 774C914 780 913 787 911 793C910 799 908 804 906 809C905 815 903 820 901 824C899 829 897 833 895 838C892 842 890 846 888 850C885 854 882 857 880 861C877 864 874 868 871 871C868 874 864 877 861 880C857 882 854 885 850 888C846 890 842 892 838 895C833 897 829 899 824 901C820 903 815 905 809 906C804 908 799 910 793 911C787 913 780 914 774 915C767 916 760 917 752 918C744 919 736 920 726 921C717 922 707 922 694 923C682 923 681 923 650 924C620 924 558 924 512 924C466 924 404 924 374 924C343 923 342 923 330 923C317 922 307 922 298 921C288 920 280 919 272 918C264 917 257 916 250 915C244 914 237 913 231 911C225 910 220 908 215 906C209 905 204 903 200 901C195 899 191 897 186 895C182 892 178 890 174 888C170 885 167 882 163 880C160 877 156 874 153 871C150 868 147 864 144 861C142 857 139 854 136 850C134 846 132 842 129 838C127 833 125 829 123 824C121 820 119 815 118 809C116 804 114 799 113 793C111 787 110 780 109 774C108 767 107 760 106 752C105 744 104 736 103 726C102 717 102 707 101 694C101 682 101 681 100 650C100 620 100 558 100 512C100 466 100 404 100 374C101 343 101 342 101 330C102 317 102 307 103 298C104 288 105 280 106 272C107 264 108 257 109 250C110 244 111 237 113 231C114 225 116 220 118 215C119 209 121 204 123 200C125 195 127 191 129 186C132 182 134 178 136 174C139 170 142 167 144 163C147 160 150 156 153 153C156 150 160 147 163 144C167 142 170 139 174 136C178 134 182 132 186 129C191 127 195 125 200 123C204 121 209 119 215 118C220 116 225 114 231 113C237 111 244 110 250 109C257 108 264 107 272 106C280 105 288 104 298 103C307 102 317 102 330 101C342 101 343 101 374 100C404 100 466 100 512 100C558 100 620 100 650 100C681 101 682 101 694 101C707 102 717 102 726 103C736 104 744 105 752 106C760 107 767 108 774 109C780 110 787 111 793 113C799 114 804 116 809 118C815 119 820 121 824 123C829 125 833 127 838 129C842 132 846 134 850 136C854 139 857 142 861 144C864 147 868 150 871 153C874 156 877 160 880 163C882 167 885 170 888 174C890 178 892 182 895 186C897 191 899 195 901 200C903 204 905 209 906 215C908 220 910 225 911 231C913 237 914 244 915 250C916 257 917 264 918 272C919 280 920 288 921 298C922 307 922 317 923 330C923 342 923 343 924 374C924 404 924 466 924 512Z";

export default function RewindIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <defs>
        <linearGradient id="rewind-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c084fc" />
          <stop offset="0.5" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#1e1058" />
        </linearGradient>
        <filter id="rewind-drop" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000000" floodOpacity="0.32" />
        </filter>
        <filter id="rewind-lift" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="18" stdDeviation="20" floodColor="#1e0b4d" floodOpacity="0.5" />
        </filter>
        <linearGradient id="rewind-bubble" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e9ddff" />
        </linearGradient>
        <linearGradient id="rewind-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fda4af" />
          <stop offset="1" stopColor="#f43f5e" />
        </linearGradient>
        <linearGradient id="rewind-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.3" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform="scale(0.0234375)">
        <path d={TILE} fill="url(#rewind-bg)" filter="url(#rewind-drop)" />
        <path d={TILE} fill="url(#rewind-sheen)" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="4" />
        <path
          d="M470 210h250c77 0 130 53 130 130v100c0 77-53 130-130 130h-10l20 92-118-92H470c-77 0-130-53-130-130V340c0-77 53-130 130-130Z"
          fill="url(#rewind-back)"
          filter="url(#rewind-lift)"
        />
        <path
          d="M300 370h360c86 0 146 60 146 146v110c0 86-60 146-146 146H420l-150 110 24-118c-72-14-134-66-134-138V516c0-86 54-146 140-146Z"
          fill="url(#rewind-bubble)"
          filter="url(#rewind-lift)"
        />
        <path d="M460 508 350 575l110 67zM600 508l-110 67 110 67z" fill="#6d28d9" stroke="#6d28d9" strokeWidth="30" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
