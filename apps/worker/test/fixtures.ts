import type { Verdict } from '../src/verdict';

export interface Fixture {
    language: string;
    code: string;
    /** Expected program output for the add-two-numbers problem ("2 3" -> "5"). */
    expected: string;
    /** Acceptable judge verdicts. A list is used where a verdict legitimately depends on the runtime. */
    expectedVerdict: Verdict | Verdict[];
}

export const FIXTURES: Record<string, Fixture> = {
    // Problem: Add two numbers ("2 3\n" -> "5")
    AC_PYTHON: {
        language: 'python',
        code: `
import sys
tokens = sys.stdin.read().split()
if len(tokens) >= 2:
    print(int(tokens[0]) + int(tokens[1]))
`,
        expected: '5',
        expectedVerdict: 'AC'
    },
    WA_PYTHON: {
        language: 'python',
        code: `
import sys
tokens = sys.stdin.read().split()
if len(tokens) >= 2:
    print(int(tokens[0]) * int(tokens[1]))
`,
        expected: '5',
        expectedVerdict: 'WA'
    },
    TLE_PYTHON: {
        language: 'python',
        code: `
while True:
    pass
`,
        expected: '5',
        expectedVerdict: 'TLE'
    },
    MLE_PYTHON: {
        language: 'python',
        code: `
arr = []
while True:
    arr.append(' ' * 10**6)
`,
        expected: '5',
        expectedVerdict: 'MLE'
    },
    FLOOD_PYTHON: {
        language: 'python',
        code: `
print('A' * 2000000)
`,
        expected: '5',
        // Output limit kills the container and the run surfaces as a runtime error.
        expectedVerdict: 'RE'
    },
    RE_PYTHON: {
        language: 'python',
        code: `
print(1 / 0)
`,
        expected: '5',
        expectedVerdict: 'RE'
    },
    FORKBOMB_PYTHON: {
        language: 'python',
        code: `
import os
while True:
    os.fork()
`,
        expected: '5',
        // PID limit makes fork() fail: either the OSError surfaces (RE) or the
        // loop keeps retrying until the wall-clock kill (TLE). Both prove containment.
        expectedVerdict: ['TLE', 'RE']
    },
    NETWORK_PYTHON: {
        language: 'python',
        code: `
import urllib.request
try:
    urllib.request.urlopen('http://example.com')
    print("Success")
except Exception:
    print("Failed")
    exit(1)
`,
        expected: '5',
        // Network is disabled: the request must fail and exit(1) -> runtime error.
        expectedVerdict: 'RE'
    },

    // C++
    AC_CPP: {
        language: 'cpp',
        code: `
#include <iostream>
int main() {
    int a, b;
    if (std::cin >> a >> b) std::cout << (a + b) << std::endl;
    return 0;
}
`,
        expected: '5',
        expectedVerdict: 'AC'
    },
    CE_CPP: {
        language: 'cpp',
        code: `
#include <iostream>
int main() {
    std::cout << "Hello"
    return 0;
}
`,
        expected: '5',
        expectedVerdict: 'CE'
    },
    TLE_CPP: {
        language: 'cpp',
        code: `
int main() {
    while (true) {}
    return 0;
}
`,
        expected: '5',
        expectedVerdict: 'TLE'
    },
    MLE_CPP: {
        language: 'cpp',
        code: `
#include <vector>
int main() {
    std::vector<char*> v;
    while (true) {
        char* p = new char[1024 * 1024];
        p[0] = 1;
        v.push_back(p);
    }
    return 0;
}
`,
        expected: '5',
        expectedVerdict: 'MLE'
    },
    FLOOD_CPP: {
        language: 'cpp',
        code: `
#include <iostream>
#include <string>
int main() {
    std::string s(200000, 'A');
    std::cout << s << std::endl;
    return 0;
}
`,
        expected: '5',
        expectedVerdict: 'RE'
    },

    // Java
    AC_JAVA: {
        language: 'java',
        code: `
import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextInt()) {
            int a = sc.nextInt();
            int b = sc.nextInt();
            System.out.println(a + b);
        }
    }
}
`,
        expected: '5',
        expectedVerdict: 'AC'
    },
    TLE_JAVA: {
        language: 'java',
        code: `
public class Main {
    public static void main(String[] args) {
        while (true) {}
    }
}
`,
        expected: '5',
        expectedVerdict: 'TLE'
    },
    MLE_JAVA: {
        language: 'java',
        code: `
import java.util.*;
public class Main {
    public static void main(String[] args) {
        List<byte[]> list = new ArrayList<>();
        while (true) {
            list.add(new byte[1024 * 1024]);
        }
    }
}
`,
        expected: '5',
        // The JVM usually dies with OutOfMemoryError (exit 1) before the kernel OOM-kills it (137).
        expectedVerdict: ['MLE', 'RE']
    },
    FLOOD_JAVA: {
        language: 'java',
        code: `
public class Main {
    public static void main(String[] args) {
        System.out.println("A".repeat(200000));
    }
}
`,
        expected: '5',
        expectedVerdict: 'RE'
    },

    // JavaScript
    AC_JS: {
        language: 'javascript',
        code: `
const fs = require('fs');
const [a, b] = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
console.log(a + b);
`,
        expected: '5',
        expectedVerdict: 'AC'
    },
    TLE_JS: {
        language: 'javascript',
        code: `
while (true) {}
`,
        expected: '5',
        expectedVerdict: 'TLE'
    },
    MLE_JS: {
        language: 'javascript',
        code: `
const arr = [];
while (true) {
    arr.push(Buffer.alloc(1024 * 1024, 1));
}
`,
        expected: '5',
        // V8 aborts (exit non-zero) or the kernel OOM-kills (137) depending on speed.
        expectedVerdict: ['MLE', 'RE']
    },
    FLOOD_JS: {
        language: 'javascript',
        code: `
console.log('A'.repeat(200000));
`,
        expected: '5',
        expectedVerdict: 'RE'
    }
};
