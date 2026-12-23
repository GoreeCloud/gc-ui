// Derived from canonical tokens; exact values verified by source tests.
const freeze=o=>{for(const v of Object.values(o))if(v&&typeof v==="object")freeze(v);return Object.freeze(o);};
export const HARMONY_CONTEXT=freeze({
  "semantic": {
    "light": {
      "positive": "#166B4B",
      "warning": "#955000",
      "negative": "#B3261E"
    },
    "dark": {
      "positive": "#95E0BB",
      "warning": "#FFCE83",
      "negative": "#FFB4AB"
    }
  },
  "accents": {
    "iris": {
      "light": {
        "brand": "#5146C8"
      },
      "dark": {
        "brand": "#BFB8FF"
      }
    },
    "lagoon": {
      "light": {
        "brand": "#00697A"
      },
      "dark": {
        "brand": "#8BE7F1"
      }
    },
    "ember": {
      "light": {
        "brand": "#A43F1D"
      },
      "dark": {
        "brand": "#FFB79F"
      }
    },
    "moss": {
      "light": {
        "brand": "#326B42"
      },
      "dark": {
        "brand": "#A9E0B3"
      }
    },
    "neutral": {
      "light": {
        "brand": "#303030"
      },
      "dark": {
        "brand": "#E0E0E0"
      }
    }
  }
});
