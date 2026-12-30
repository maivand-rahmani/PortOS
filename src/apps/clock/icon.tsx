import type { SVGProps } from "react";

export default function ClockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <defs>
        <linearGradient id="clock-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b3c41" />
          <stop offset="1" stopColor="#0c0c0e" />
        </linearGradient>
        <filter id="clock-drop" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000000" floodOpacity="0.32" />
        </filter>
        <radialGradient id="clock-face" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.82" stopColor="#fbfbfd" />
          <stop offset="1" stopColor="#dcdde2" />
        </radialGradient>
        <filter id="clock-fsh" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="10" stdDeviation="16" floodColor="#000000" floodOpacity="0.5" />
        </filter>
        <linearGradient id="clock-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="clock-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.18" />
        </linearGradient>
      </defs>
      {/* Drawn on a 1024 grid. */}
      <g transform="scale(0.0234375)">
        <path d="M924 512C924 558 924 620 924 650C923 681 923 682 923 694C922 707 922 717 921 726C920 736 919 744 918 752C917 760 916 767 915 774C914 780 913 787 911 793C910 799 908 804 906 809C905 815 903 820 901 824C899 829 897 833 895 838C892 842 890 846 888 850C885 854 882 857 880 861C877 864 874 868 871 871C868 874 864 877 861 880C857 882 854 885 850 888C846 890 842 892 838 895C833 897 829 899 824 901C820 903 815 905 809 906C804 908 799 910 793 911C787 913 780 914 774 915C767 916 760 917 752 918C744 919 736 920 726 921C717 922 707 922 694 923C682 923 681 923 650 924C620 924 558 924 512 924C466 924 404 924 374 924C343 923 342 923 330 923C317 922 307 922 298 921C288 920 280 919 272 918C264 917 257 916 250 915C244 914 237 913 231 911C225 910 220 908 215 906C209 905 204 903 200 901C195 899 191 897 186 895C182 892 178 890 174 888C170 885 167 882 163 880C160 877 156 874 153 871C150 868 147 864 144 861C142 857 139 854 136 850C134 846 132 842 129 838C127 833 125 829 123 824C121 820 119 815 118 809C116 804 114 799 113 793C111 787 110 780 109 774C108 767 107 760 106 752C105 744 104 736 103 726C102 717 102 707 101 694C101 682 101 681 100 650C100 620 100 558 100 512C100 466 100 404 100 374C101 343 101 342 101 330C102 317 102 307 103 298C104 288 105 280 106 272C107 264 108 257 109 250C110 244 111 237 113 231C114 225 116 220 118 215C119 209 121 204 123 200C125 195 127 191 129 186C132 182 134 178 136 174C139 170 142 167 144 163C147 160 150 156 153 153C156 150 160 147 163 144C167 142 170 139 174 136C178 134 182 132 186 129C191 127 195 125 200 123C204 121 209 119 215 118C220 116 225 114 231 113C237 111 244 110 250 109C257 108 264 107 272 106C280 105 288 104 298 103C307 102 317 102 330 101C342 101 343 101 374 100C404 100 466 100 512 100C558 100 620 100 650 100C681 101 682 101 694 101C707 102 717 102 726 103C736 104 744 105 752 106C760 107 767 108 774 109C780 110 787 111 793 113C799 114 804 116 809 118C815 119 820 121 824 123C829 125 833 127 838 129C842 132 846 134 850 136C854 139 857 142 861 144C864 147 868 150 871 153C874 156 877 160 880 163C882 167 885 170 888 174C890 178 892 182 895 186C897 191 899 195 901 200C903 204 905 209 906 215C908 220 910 225 911 231C913 237 914 244 915 250C916 257 917 264 918 272C919 280 920 288 921 298C922 307 922 317 923 330C923 342 923 343 924 374C924 404 924 466 924 512Z" fill="url(#clock-bg)" filter="url(#clock-drop)" />
        <circle cx="512" cy="512" r="344" fill="url(#clock-face)" filter="url(#clock-fsh)" />
        <path d="M512 220L512 190" stroke="#1c1c1e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M544 212L546 192" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M575 217L579 197" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M605 225L612 206" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M635 236L643 218" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M658 259L673 233" stroke="#1c1c1e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M690 268L701 251" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M714 288L727 273" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M736 310L751 297" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M756 334L773 323" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M765 366L791 351" stroke="#1c1c1e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M788 389L806 381" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M799 419L818 412" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M807 449L827 445" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M812 480L832 478" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M804 512L834 512" stroke="#1c1c1e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M812 544L832 546" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M807 575L827 579" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M799 605L818 612" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M788 635L806 643" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M765 658L791 673" stroke="#1c1c1e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M756 690L773 701" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M736 714L751 727" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M714 736L727 751" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M690 756L701 773" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M658 765L673 791" stroke="#1c1c1e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M635 788L643 806" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M605 799L612 818" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M575 807L579 827" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M544 812L546 832" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M512 804L512 834" stroke="#1c1c1e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M480 812L478 832" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M449 807L445 827" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M419 799L412 818" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M389 788L381 806" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M366 765L351 791" stroke="#1c1c1e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M334 756L323 773" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M310 736L297 751" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M288 714L273 727" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M268 690L251 701" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M259 658L233 673" stroke="#1c1c1e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M236 635L218 643" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M225 605L206 612" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M217 575L197 579" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M212 544L192 546" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M220 512L190 512" stroke="#1c1c1e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M212 480L192 478" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M217 449L197 445" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M225 419L206 412" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M236 389L218 381" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M259 366L233 351" stroke="#1c1c1e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M268 334L251 323" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M288 310L273 297" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M310 288L297 273" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M334 268L323 251" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M366 259L351 233" stroke="#1c1c1e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M389 236L381 218" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M419 225L412 206" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M449 217L445 197" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M480 212L478 192" stroke="#9a9aa0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <text x="635" y="322" textAnchor="middle" fontSize="66" fontWeight="500" fontFamily="system-ui, sans-serif" fill="#1c1c1e">1</text>
        <text x="725" y="412" textAnchor="middle" fontSize="66" fontWeight="500" fontFamily="system-ui, sans-serif" fill="#1c1c1e">2</text>
        <text x="758" y="535" textAnchor="middle" fontSize="66" fontWeight="500" fontFamily="system-ui, sans-serif" fill="#1c1c1e">3</text>
        <text x="725" y="658" textAnchor="middle" fontSize="66" fontWeight="500" fontFamily="system-ui, sans-serif" fill="#1c1c1e">4</text>
        <text x="635" y="748" textAnchor="middle" fontSize="66" fontWeight="500" fontFamily="system-ui, sans-serif" fill="#1c1c1e">5</text>
        <text x="512" y="781" textAnchor="middle" fontSize="66" fontWeight="500" fontFamily="system-ui, sans-serif" fill="#1c1c1e">6</text>
        <text x="389" y="748" textAnchor="middle" fontSize="66" fontWeight="500" fontFamily="system-ui, sans-serif" fill="#1c1c1e">7</text>
        <text x="299" y="658" textAnchor="middle" fontSize="66" fontWeight="500" fontFamily="system-ui, sans-serif" fill="#1c1c1e">8</text>
        <text x="266" y="535" textAnchor="middle" fontSize="66" fontWeight="500" fontFamily="system-ui, sans-serif" fill="#1c1c1e">9</text>
        <text x="299" y="412" textAnchor="middle" fontSize="66" fontWeight="500" fontFamily="system-ui, sans-serif" fill="#1c1c1e">10</text>
        <text x="389" y="322" textAnchor="middle" fontSize="66" fontWeight="500" fontFamily="system-ui, sans-serif" fill="#1c1c1e">11</text>
        <text x="512" y="289" textAnchor="middle" fontSize="66" fontWeight="500" fontFamily="system-ui, sans-serif" fill="#1c1c1e">12</text>
        <path d="M512 512L378 418" stroke="#1c1c1e" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M512 512L696 372" stroke="#1c1c1e" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M478 572L600 280" stroke="#ff9500" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="512" cy="512" r="24" fill="#ff9500" />
        <circle cx="512" cy="512" r="9" fill="#ffffff" />
        <path d="M924 512C924 558 924 620 924 650C923 681 923 682 923 694C922 707 922 717 921 726C920 736 919 744 918 752C917 760 916 767 915 774C914 780 913 787 911 793C910 799 908 804 906 809C905 815 903 820 901 824C899 829 897 833 895 838C892 842 890 846 888 850C885 854 882 857 880 861C877 864 874 868 871 871C868 874 864 877 861 880C857 882 854 885 850 888C846 890 842 892 838 895C833 897 829 899 824 901C820 903 815 905 809 906C804 908 799 910 793 911C787 913 780 914 774 915C767 916 760 917 752 918C744 919 736 920 726 921C717 922 707 922 694 923C682 923 681 923 650 924C620 924 558 924 512 924C466 924 404 924 374 924C343 923 342 923 330 923C317 922 307 922 298 921C288 920 280 919 272 918C264 917 257 916 250 915C244 914 237 913 231 911C225 910 220 908 215 906C209 905 204 903 200 901C195 899 191 897 186 895C182 892 178 890 174 888C170 885 167 882 163 880C160 877 156 874 153 871C150 868 147 864 144 861C142 857 139 854 136 850C134 846 132 842 129 838C127 833 125 829 123 824C121 820 119 815 118 809C116 804 114 799 113 793C111 787 110 780 109 774C108 767 107 760 106 752C105 744 104 736 103 726C102 717 102 707 101 694C101 682 101 681 100 650C100 620 100 558 100 512C100 466 100 404 100 374C101 343 101 342 101 330C102 317 102 307 103 298C104 288 105 280 106 272C107 264 108 257 109 250C110 244 111 237 113 231C114 225 116 220 118 215C119 209 121 204 123 200C125 195 127 191 129 186C132 182 134 178 136 174C139 170 142 167 144 163C147 160 150 156 153 153C156 150 160 147 163 144C167 142 170 139 174 136C178 134 182 132 186 129C191 127 195 125 200 123C204 121 209 119 215 118C220 116 225 114 231 113C237 111 244 110 250 109C257 108 264 107 272 106C280 105 288 104 298 103C307 102 317 102 330 101C342 101 343 101 374 100C404 100 466 100 512 100C558 100 620 100 650 100C681 101 682 101 694 101C707 102 717 102 726 103C736 104 744 105 752 106C760 107 767 108 774 109C780 110 787 111 793 113C799 114 804 116 809 118C815 119 820 121 824 123C829 125 833 127 838 129C842 132 846 134 850 136C854 139 857 142 861 144C864 147 868 150 871 153C874 156 877 160 880 163C882 167 885 170 888 174C890 178 892 182 895 186C897 191 899 195 901 200C903 204 905 209 906 215C908 220 910 225 911 231C913 237 914 244 915 250C916 257 917 264 918 272C919 280 920 288 921 298C922 307 922 317 923 330C923 342 923 343 924 374C924 404 924 466 924 512Z" fill="url(#clock-sheen)" style={{ mixBlendMode: "soft-light" }} />
        <path d="M924 512C924 558 924 620 924 650C923 681 923 682 923 694C922 707 922 717 921 726C920 736 919 744 918 752C917 760 916 767 915 774C914 780 913 787 911 793C910 799 908 804 906 809C905 815 903 820 901 824C899 829 897 833 895 838C892 842 890 846 888 850C885 854 882 857 880 861C877 864 874 868 871 871C868 874 864 877 861 880C857 882 854 885 850 888C846 890 842 892 838 895C833 897 829 899 824 901C820 903 815 905 809 906C804 908 799 910 793 911C787 913 780 914 774 915C767 916 760 917 752 918C744 919 736 920 726 921C717 922 707 922 694 923C682 923 681 923 650 924C620 924 558 924 512 924C466 924 404 924 374 924C343 923 342 923 330 923C317 922 307 922 298 921C288 920 280 919 272 918C264 917 257 916 250 915C244 914 237 913 231 911C225 910 220 908 215 906C209 905 204 903 200 901C195 899 191 897 186 895C182 892 178 890 174 888C170 885 167 882 163 880C160 877 156 874 153 871C150 868 147 864 144 861C142 857 139 854 136 850C134 846 132 842 129 838C127 833 125 829 123 824C121 820 119 815 118 809C116 804 114 799 113 793C111 787 110 780 109 774C108 767 107 760 106 752C105 744 104 736 103 726C102 717 102 707 101 694C101 682 101 681 100 650C100 620 100 558 100 512C100 466 100 404 100 374C101 343 101 342 101 330C102 317 102 307 103 298C104 288 105 280 106 272C107 264 108 257 109 250C110 244 111 237 113 231C114 225 116 220 118 215C119 209 121 204 123 200C125 195 127 191 129 186C132 182 134 178 136 174C139 170 142 167 144 163C147 160 150 156 153 153C156 150 160 147 163 144C167 142 170 139 174 136C178 134 182 132 186 129C191 127 195 125 200 123C204 121 209 119 215 118C220 116 225 114 231 113C237 111 244 110 250 109C257 108 264 107 272 106C280 105 288 104 298 103C307 102 317 102 330 101C342 101 343 101 374 100C404 100 466 100 512 100C558 100 620 100 650 100C681 101 682 101 694 101C707 102 717 102 726 103C736 104 744 105 752 106C760 107 767 108 774 109C780 110 787 111 793 113C799 114 804 116 809 118C815 119 820 121 824 123C829 125 833 127 838 129C842 132 846 134 850 136C854 139 857 142 861 144C864 147 868 150 871 153C874 156 877 160 880 163C882 167 885 170 888 174C890 178 892 182 895 186C897 191 899 195 901 200C903 204 905 209 906 215C908 220 910 225 911 231C913 237 914 244 915 250C916 257 917 264 918 272C919 280 920 288 921 298C922 307 922 317 923 330C923 342 923 343 924 374C924 404 924 466 924 512Z" stroke="url(#clock-rim)" strokeWidth="5" />
      </g>
    </svg>
  );
}
