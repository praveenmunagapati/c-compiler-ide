export const PRESETS = {
  linkedlist: [
    'Linked List Pointers & Structs',
    `#include <stdio.h>\n#include <stdlib.h>\n\nstruct Node {\n    int data;\n    struct Node *next;\n};\n\nint main(void) {\n    struct Node *head = NULL;\n    struct Node *second = NULL;\n    struct Node *third = NULL;\n\n    head = (struct Node *)malloc(sizeof(struct Node));\n    second = (struct Node *)malloc(sizeof(struct Node));\n    third = (struct Node *)malloc(sizeof(struct Node));\n\n    if (!head || !second || !third) {\n        printf("Memory allocation failed\\n");\n        return 1;\n    }\n\n    head->data = 10;\n    head->next = second;\n\n    second->data = 20;\n    second->next = third;\n\n    third->data = 30;\n    third->next = NULL;\n\n    struct Node *temp = head;\n    while (temp != NULL) {\n        printf("%d -> ", temp->data);\n        temp = temp->next;\n    }\n    printf("NULL\\n");\n\n    temp = head;\n    while (temp != NULL) {\n        struct Node *next = temp->next;\n        free(temp);\n        temp = next;\n    }\n\n    return 0;\n}\n`
  ],
  hello: [
    'Hello World',
    '#include <stdio.h>\n\nint main(void) {\n    printf("Hello, World!\\n");\n    return 0;\n}\n'
  ],
  macros: [
    'Preprocessor Macros',
    '#include <stdio.h>\n\n#define SQUARE(x) ((x) * (x))\n#define APP_NAME "C11 WASM IDE"\n\nint main(void) {\n    int v = 7;\n    printf("%s: %d^2 = %d\\n", APP_NAME, v, SQUARE(v));\n    return 0;\n}\n'
  ],
  loops: [
    'Control Flow & Loops',
    '#include <stdio.h>\n\nint main(void) {\n    int sum = 0;\n    for (int i = 1; i <= 5; i++) {\n        if (i % 2 == 0)\n            printf("even: %d\\n", i);\n        else\n            printf("odd:  %d\\n", i);\n        sum += i;\n    }\n    printf("total = %d\\n", sum);\n    return 0;\n}\n'
  ],
  memory: [
    'Pointers & Heap Memory',
    '#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    int n = 4;\n    int *arr = (int *)malloc(n * sizeof(int));\n    if (!arr) return 1;\n    for (int i = 0; i < n; i++)\n        arr[i] = (i + 1) * 10;\n    for (int i = 0; i < n; i++)\n        printf("arr[%d] = %d\\n", i, arr[i]);\n    free(arr);\n    return 0;\n}\n'
  ],
  structs: [
    'Structs & Typedef',
    '#include <stdio.h>\n\ntypedef struct {\n    int x;\n    int y;\n} Point;\n\nPoint add(Point a, Point b) {\n    Point r = { a.x + b.x, a.y + b.y };\n    return r;\n}\n\nint main(void) {\n    Point p = add((Point){1, 2}, (Point){3, 4});\n    printf("Point sum: (%d, %d)\\n", p.x, p.y);\n    return 0;\n}\n'
  ],
  recursion: [
    'Recursive Functions (Factorial & Fibonacci)',
    '#include <stdio.h>\n\nint factorial(int n) {\n    if (n <= 1)\n        return 1;\n    return n * factorial(n - 1);\n}\n\nint fibonacci(int n) {\n    if (n <= 0) return 0;\n    if (n == 1) return 1;\n    return fibonacci(n - 1) + fibonacci(n - 2);\n}\n\nint main(void) {\n    int num = 4;\n    int fact = factorial(num);\n    int fib = fibonacci(4);\n    printf("factorial(%d) = %d\\n", num, fact);\n    printf("fibonacci(4) = %d\\n", fib);\n    return 0;\n}\n'
  ],
};
