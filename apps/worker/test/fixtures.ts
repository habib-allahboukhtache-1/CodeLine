export const FIXTURES = {
    // Problem: Add two numbers ("2 3\n" -> "5")
    AC_PYTHON: {
        language: 'python',
        code: `
import sys
tokens = sys.stdin.read().split()
if len(tokens) >= 2:
    print(int(tokens[0]) + int(tokens[1]))
`,
        expected: '5'
    },
    WA_PYTHON: {
        language: 'python',
        code: `
import sys
tokens = sys.stdin.read().split()
if len(tokens) >= 2:
    print(int(tokens[0]) * int(tokens[1]))
`,
        expected: '5'
    },
    TLE_PYTHON: {
        language: 'python',
        code: `
while True:
    pass
`,
        expected: '5'
    },
    MLE_PYTHON: {
        language: 'python',
        code: `
arr = []
while True:
    arr.append(' ' * 10**6)
`,
        expected: '5'
    },
    FLOOD_PYTHON: {
        language: 'python',
        code: `
print('A' * 2000000)
`,
        expected: '5'
    },
    RE_PYTHON: {
        language: 'python',
        code: `
print(1 / 0)
`,
        expected: '5'
    },
    FORKBOMB_PYTHON: {
        language: 'python',
        code: `
import os
while True:
    os.fork()
`,
        expected: '5'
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
        expected: '5'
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
        expected: '5'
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
        expected: '5'
    },
    TLE_CPP: {
        language: 'cpp',
        code: `
int main() {
    while (true) {}
    return 0;
}
`,
        expected: '5'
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
        expected: '5'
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
        expected: '5'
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
        expected: '5'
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
        expected: '5'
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
        expected: '5'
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
        expected: '5'
    },

    // JavaScript
    AC_JS: {
        language: 'javascript',
        code: `
const fs = require('fs');
const [a, b] = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
console.log(a + b);
`,
        expected: '5'
    },
    TLE_JS: {
        language: 'javascript',
        code: `
while (true) {}
`,
        expected: '5'
    },
    MLE_JS: {
        language: 'javascript',
        code: `
const arr = [];
while (true) {
    arr.push(Buffer.alloc(1024 * 1024, 1));
}
`,
        expected: '5'
    },
    FLOOD_JS: {
        language: 'javascript',
        code: `
console.log('A'.repeat(200000));
`,
        expected: '5'
    }
};
