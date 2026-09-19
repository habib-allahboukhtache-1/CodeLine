export const FIXTURES = {
    // Problem: Add two numbers
    // Input: "2 3\\n", Output: "5\\n"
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
    print(int(tokens[0]) * int(tokens[1])) # multiply instead of add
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
    RE_PYTHON: {
        language: 'python',
        code: `
print(1 / 0)
`,
        expected: '5'
    },
    CE_CPP: {
        language: 'cpp',
        code: `
#include <iostream>
int main() {
    std::cout << "Hello" // Missing semicolon
    return 0;
}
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
except Exception as e:
    print("Failed")
    exit(1)
`,
        expected: '5'
    }
};
