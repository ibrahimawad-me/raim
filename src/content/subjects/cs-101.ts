import { getSubjectById } from "@/content/registry";
import type { SubjectContentBundle } from "@/types/curriculum";

export const CS_101_CONTENT: SubjectContentBundle = {
  subject: getSubjectById("cs-101")!,
  lectures: [
    {
      id: "cs-ch-1",
      subjectId: "cs-101",
      number: 1,
      title: "Memory, Types & Operators",
      summary: "Integer truncation, implicit type promotion, and prefix/postfix evaluation rules.",
      updatedAt: "2026-12-27",
      sections: [
        {
          id: "cs-1-1",
          number: "1.1",
          title: "Integer Division & Type Promotion",
          guidingQuestion:
            "Why does `double x = 5 / 2;` store `2.0` instead of `2.5` even though `x` is a `double`?",
          isExamFocused: true,
          updatedAt: "2026-12-27",
          content:
            "In C++, arithmetic operators determine their result type from their operands BEFORE assignment happens. When both operands of `/` are `int`, C++ performs integer division and truncates the fractional part toward zero. Only after `5 / 2` evaluates to `2` is that integer widened to `2.0` for assignment to `double x`. To preserve decimals, at least one operand must be a floating-point type such as `5.0 / 2` or `static_cast<double>(a) / b`.",
          codeSnippet: {
            language: "cpp",
            filename: "division_trace.cpp",
            code: `#include <iostream>
using namespace std;

int main() {
    double a = 5 / 2;                    // 2.0 (int / int first)
    double b = 5.0 / 2;                  // 2.5 (promoted to double)
    double c = static_cast<double>(5) / 2; // 2.5 (explicit cast)
    cout << a << " | " << b << " | " << c << endl;
    return 0;
}`,
            caption: "Output: 2 | 2.5 | 2.5",
          },
          examNote:
            "Watch compound expressions like `(9 / 5) * c + 32`: because `9 / 5` is `1`, the entire Celsius-to-Fahrenheit formula silently breaks unless written as `9.0 / 5.0`.",
          rememberBox:
            "The modulo operator `%` ONLY works on integral types (`int`, `long`, `char`). Applying `%` to a `double` or `float` causes a compile-time error.",
          quickSummary: [
            "`int / int` always truncates toward zero before assignment.",
            "Promote at least one operand (`5.0 / 2` or `static_cast<double>(x)`) for floating-point division.",
            "`%` is valid strictly for integers; its sign matches the left operand in C++11+.",
          ],
        },
        {
          id: "cs-1-2",
          number: "1.2",
          title: "Prefix (`++i`) vs. Postfix (`i++`) Tracing",
          guidingQuestion:
            "How do you trace mixed prefix and postfix expressions cleanly without losing track of variable states?",
          isExamFocused: true,
          updatedAt: "2026-12-27",
          content:
            "Both `++x` and `x++` increase `x` by `1`, but they return different values to the surrounding expression. Prefix `++x` increments `x` first and yields the updated value. Postfix `x++` saves a temporary copy of the current value, increments `x`, and yields the old copy. Maintain a two-column trace table (Current Value vs. Expression Value) on every exam trace question.",
          codeSnippet: {
            language: "cpp",
            filename: "prefix_postfix.cpp",
            code: `#include <iostream>
using namespace std;

int main() {
    int a = 5, b = 5;
    int result = (++a) + (b++);
    // a is now 6 (used 6), b is now 6 (used 5)
    cout << result << " " << a << " " << b << endl;
    return 0;
}`,
            caption: "Output: 11 6 6",
          },
          examNote:
            "Never modify the same variable twice inside one unsequenced expression like `i++ + ++i` — in C++ that is Undefined Behavior.",
          rememberBox:
            "Prefix = Change THEN use. Postfix = Use THEN change.",
          quickSummary: [
            "Prefix `++a`: increments `a` immediately and returns the new value.",
            "Postfix `b++`: returns the old value of `b`, then increments `b`.",
            "In standalone `for` loop steps (`++i` vs `i++`), both produce identical iteration counts.",
          ],
        },
      ],
    },
    {
      id: "cs-ch-2",
      subjectId: "cs-101",
      number: 2,
      title: "Functions, Arrays & Pointers",
      summary: "Value vs. reference parameters, array decay to pointers, and safe dereferencing.",
      updatedAt: "2026-12-27",
      sections: [
        {
          id: "cs-2-1",
          number: "2.1",
          title: "Pass-by-Value vs. Pass-by-Reference (`&`)",
          guidingQuestion:
            "Why does a swap function fail to modify caller variables unless its parameters use `&`?",
          isExamFocused: true,
          updatedAt: "2026-12-27",
          content:
            "By default, C++ passes arguments by value: the function receives an independent copy stored at a separate stack address, so mutating parameters leaves the caller untouched. Adding `&` (`int& x`) binds the parameter directly as an alias to the caller's variable, allowing mutations to persist after the function returns without copying large objects.",
          codeSnippet: {
            language: "cpp",
            filename: "swap_ref.cpp",
            code: `#include <iostream>
using namespace std;

void swapRef(int& x, int& y) {
    int temp = x;
    x = y;
    y = temp;
}

int main() {
    int first = 10, second = 25;
    swapRef(first, second);
    cout << first << " " << second << endl;
    return 0;
}`,
            caption: "Output: 25 10",
          },
          examNote:
            "C-style arrays (`int arr[]`) decay to pointers when passed to functions, so modifying `arr[i]` inside a function ALWAYS mutates the original array even without `&`.",
          rememberBox:
            "You cannot pass a literal constant like `swapRef(5, 10)` to a non-const reference `int&`. Use `const T&` for read-only reference parameters.",
          quickSummary: [
            "Pass-by-value copies data; caller variables never change.",
            "Pass-by-reference (`T&`) aliases the caller's memory directly.",
            "Arrays decay to pointers on function calls, so element edits mutate caller data.",
          ],
        },
        {
          id: "cs-2-2",
          number: "2.2",
          title: "Pointer Dereferencing & Array Decay",
          guidingQuestion:
            "What is the exact difference between `&x`, `p`, `*p`, and `*(p + 1)` in memory?",
          isExamFocused: true,
          updatedAt: "2026-12-27",
          content:
            "A pointer variable stores the memory address of another variable. The address-of operator `&x` obtains the address of `x`, while the dereference operator `*p` reads or writes the value stored at the address held in `p`. When `p` points into an `int` array, `p + 1` advances by `sizeof(int)` bytes (typically 4 bytes), not 1 byte, so `*(p + i)` is strictly equivalent to `arr[i]`.",
          codeSnippet: {
            language: "cpp",
            filename: "pointers_array.cpp",
            code: `#include <iostream>
using namespace std;

int main() {
    int nums[3] = {10, 20, 30};
    int* p = nums;        // points to nums[0]
    *(p + 1) = 99;        // mutates nums[1]
    cout << *p << " " << nums[1] << " " << *(p + 2) << endl;
    return 0;
}`,
            caption: "Output: 10 99 30",
          },
          examNote:
            "Always initialize unassigned pointers to `nullptr` and never dereference a `nullptr` or dangling pointer—doing so triggers a segmentation fault.",
          rememberBox:
            "Read declarations right-to-left: `int* p` means `p` is a pointer to `int`. Note that `int* a, b;` declares `a` as `int*` and `b` as plain `int`!",
          quickSummary: [
            "`&x` returns the memory address of `x`; `*p` accesses the value at address `p`.",
            "Pointer arithmetic scales automatically by `sizeof(T)`.",
            "`arr[i]` is syntactic sugar for `*(arr + i)`.",
          ],
        },
      ],
    },
  ],
  pdfs: [
    {
      id: "cs-pdf-1",
      title: "Lecture 01 — Memory Model, Data Types & Type Casting",
      lectureNo: 1,
      lectureGroup: "Lecture 01",
      lectureGroupAr: "المحاضرة 01",
      category: "slides",
      url: "/pdfs/cs-101/lec-01-types-memory.pdf",
      size: "1.8 MB",
      updatedAt: "2026-12-19",
    },
    {
      id: "cs-pdf-2",
      title: "Operators, Precedence Table & Prefix/Postfix Trace Sheet",
      lectureNo: 1,
      lectureGroup: "Lecture 01",
      lectureGroupAr: "المحاضرة 01",
      category: "summary",
      url: "/pdfs/cs-101/sum-01-operators-tracing.pdf",
      size: "640 KB",
      updatedAt: "2026-12-27",
      isNew: true,
    },
    {
      id: "cs-pdf-3",
      title: "Lecture 02 — Functions, Call Stack, Arrays & Pointers",
      lectureNo: 2,
      lectureGroup: "Lecture 02",
      lectureGroupAr: "المحاضرة 02",
      category: "slides",
      url: "/pdfs/cs-101/lec-02-functions-pointers.pdf",
      size: "2.3 MB",
      updatedAt: "2026-12-25",
    },
    {
      id: "cs-pdf-4",
      title: "Pointer Arithmetic & Reference Traps — 1-Page Reference",
      lectureNo: 2,
      lectureGroup: "Lecture 02",
      lectureGroupAr: "المحاضرة 02",
      category: "summary",
      url: "/pdfs/cs-101/sum-02-pointers.pdf",
      size: "490 KB",
      updatedAt: "2026-12-27",
      isNew: true,
    },
    {
      id: "cs-pdf-5",
      title: "Verified Past Midterm & Practical Tracing Solutions",
      lectureGroup: "Exam Archive",
      lectureGroupAr: "أرشيف الامتحانات",
      category: "past-exam",
      url: "/pdfs/cs-101/past-midterm-solutions.pdf",
      size: "1.2 MB",
      updatedAt: "2026-12-26",
      isNew: true,
    },
  ],
  examNightSheet: {
    keyNumbers: [
      {
        label: "Typical sizeof(int) on 64-bit",
        value: "4 B",
        isNumeric: true,
        note: "32 bits · range approx. -2.14e9 to +2.14e9",
      },
      {
        label: "Typical sizeof(double)",
        value: "8 B",
        isNumeric: true,
        note: "IEEE-754 double precision (~15–17 decimal digits)",
      },
      {
        label: "Valid indices for int a[N]",
        value: "0 .. N-1",
        isNumeric: true,
        note: "Accessing a[N] is out-of-bounds undefined behavior",
      },
      {
        label: "Null terminator in C-strings",
        value: "'\\0'",
        isNumeric: true,
        note: "char s[5] holds at most 4 visible characters + '\\0'",
      },
    ],
    distinctions: [
      {
        leftLabel: "Prefix (++i)",
        rightLabel: "Postfix (i++)",
        leftDetail: "Increments i first, then evaluates to the new value.",
        rightDetail: "Evaluates to the old value of i, then increments i.",
        examTrap:
          "int a = 5; cout << a++; prints 5 (not 6), though a becomes 6 immediately after.",
      },
      {
        leftLabel: "Pass-by-Value (int x)",
        rightLabel: "Pass-by-Reference (int& x)",
        leftDetail: "Copies argument onto the callee stack; caller variable is untouched.",
        rightDetail: "Binds directly to caller's variable; edits persist after return.",
        examTrap:
          "Arrays always decay to pointers—passing int arr[] lets the function mutate caller elements without `&`.",
      },
      {
        leftLabel: "Pointer Address (p)",
        rightLabel: "Dereferenced Value (*p)",
        leftDetail: "Holds a hex memory address (e.g., 0x7ffee4b0).",
        rightDetail: "Accesses the actual data stored at that memory address.",
        examTrap:
          "p++ moves the pointer to the next element; (*p)++ increments the pointed-to integer value.",
      },
    ],
    keyFormulasOrProofs: [
      {
        title: "Safe Floating-Point Division Pattern",
        expression: "double avg = static_cast<double>(sum) / count;",
        isCode: true,
        note: "Prevents silent integer truncation when both sum and count are int.",
      },
      {
        title: "Array Indexing & Pointer Equivalence",
        expression: "arr[i]  ===  *(arr + i)    and    &arr[i]  ===  (arr + i)",
        isCode: true,
        note: "Adding i shifts the byte address by i * sizeof(element_type).",
      },
      {
        title: "For-Loop Execution Order",
        expression: "1. init  ->  2. condition  ->  3. body  ->  4. update  ->  repeat 2",
        isCode: true,
        note: "A `do-while` loop always runs its body at least once; `while` and `for` may run 0 times.",
      },
      {
        title: "Switch Statement Fall-Through Rule",
        expression: "case 1: doA(); break; // Omitting break executes case 2 as well!",
        isCode: true,
        note: "Frequent exam trap: trace every line after a matching case until hitting `break` or `}`.",
      },
    ],
  },
  questions: [
    {
      id: "CS-001",
      subjectId: "cs-101",
      lectureId: "cs-ch-1",
      type: "mcq",
      sourceBadge: "doctor",
      question: "What is the exact output of the following C++ program?",
      code: `int a = 5, b = 2;\ndouble res = a / b;\ncout << res << endl;`,
      options: ["2", "2.5", "2.00", "Compile error"],
      correctAnswerText: "2",
      hintAr: "تذكّر أن قسمة عدد صحيح على عدد صحيح تُنفّذ أولًا قبل التحويل إلى double.",
      explanation:
        "Both `a` and `b` are `int`, so `a / b` performs integer division yielding `2`. Converting to `double` stores `2.0`, which `cout` prints as `2` by default.",
    },
    {
      id: "CS-002",
      subjectId: "cs-101",
      lectureId: "cs-ch-1",
      type: "mcq",
      sourceBadge: "past-exam",
      question: "What does the following snippet print to standard output?",
      code: `int a = 5, b = 5;\ncout << (++a) + (b++) << " " << b;`,
      options: ["11 6", "11 5", "12 6", "10 6"],
      correctAnswerText: "11 6",
      hintAr: "في ++a نزيد أولًا ثم نستخدم، وفي b++ نستخدم القيمة القديمة ثم نزيد.",
      explanation:
        "`++a` increments `a` to 6 and evaluates to 6. `b++` evaluates to 5 and then increments `b` to 6. The sum is `6 + 5 = 11`, followed by the updated `b` (`6`).",
    },
    {
      id: "CS-003",
      subjectId: "cs-101",
      lectureId: "cs-ch-1",
      type: "tf",
      sourceBadge: "doctor",
      question:
        "The modulo operator (%) in C++ can be applied directly to `double` operands to compute fractional remainders.",
      options: ["True", "False"],
      correctAnswerText: "False",
      hintAr: "معامل باقي القسمة % يعمل فقط على الأنواع الصحيحة في C++.",
      explanation:
        "`%` is defined only for integral types (`int`, `long`, `char`). Floating-point remainders require `fmod()` from `<cmath>`.",
    },
    {
      id: "CS-004",
      subjectId: "cs-101",
      lectureId: "cs-ch-1",
      type: "mcq",
      sourceBadge: "doctor",
      question:
        "Which expression safely converts `int sum` and `int count` to produce a floating-point average?",
      options: [
        "static_cast<double>(sum) / count",
        "static_cast<double>(sum / count)",
        "(double)(sum / count)",
        "sum / count * 1.0",
      ],
      correctAnswerText: "static_cast<double>(sum) / count",
      hintAr: "يجب تحويل أحد المعاملين إلى double قبل تنفيذ عملية القسمة نفسها.",
      explanation:
        "Casting `sum` before dividing promotes `count` to `double` and performs floating-point division. Casting after `sum / count` happens too late.",
    },
    {
      id: "CS-005",
      subjectId: "cs-101",
      lectureId: "cs-ch-1",
      type: "mcq",
      sourceBadge: "past-exam",
      question: "What is printed when this `switch` statement executes?",
      code: `int x = 2;\nswitch (x) {\n    case 1: cout << "A"; break;\n    case 2: cout << "B";\n    case 3: cout << "C"; break;\n    default: cout << "D";\n}`,
      options: ["BC", "B", "BCD", "C"],
      correctAnswerText: "BC",
      hintAr: "لاحظ غياب جملة break في نهاية case 2 (سقوط تلقائي للحالة التالية).",
      explanation:
        "`case 2` matches and prints `B`. Because there is no `break`, execution falls through into `case 3`, prints `C`, and then stops at `break`.",
    },
    {
      id: "CS-006",
      subjectId: "cs-101",
      lectureId: "cs-ch-1",
      type: "mcq",
      sourceBadge: "ai-practice",
      question: "What is the value of `-7 % 3` in modern C++ (C++11 and later)?",
      options: ["-1", "2", "1", "-2"],
      correctAnswerText: "-1",
      hintAr: "إشارة ناتج % تتبع إشارة العدد المقسوم (الطرف الأيسر).",
      explanation:
        "In C++11+, integer division truncates toward zero (`-7 / 3 == -2`), and the remainder satisfies `(a / b) * b + a % b == a`, giving `-1`.",
    },
    {
      id: "CS-007",
      subjectId: "cs-101",
      lectureId: "cs-ch-1",
      type: "tf",
      sourceBadge: "doctor",
      question:
        "A `do-while` loop is guaranteed to execute its body at least once even if its condition is initially false.",
      options: ["True", "False"],
      correctAnswerText: "True",
      hintAr: "في do-while يتم فحص الشرط بعد تنفيذ جسم الحلقة وليس قبله.",
      explanation:
        "`do-while` is a post-test loop: the body runs first, then the condition is evaluated.",
    },
    {
      id: "CS-008",
      subjectId: "cs-101",
      lectureId: "cs-ch-1",
      type: "mcq",
      sourceBadge: "past-exam",
      question: "How many times does the following loop execute?",
      code: `for (int i = 0; i < 10; i += 3) {\n    cout << i << " ";\n}`,
      options: ["4", "3", "5", "Infinite"],
      correctAnswerText: "4",
      hintAr: "تتبّع قيم i واحدة بواحدة: 0، 3، 6، 9، ثم 12.",
      explanation:
        "`i` takes values `0, 3, 6, 9` (4 iterations). On the next step `i` becomes `12`, which fails `i < 10`.",
    },
    {
      id: "CS-009",
      subjectId: "cs-101",
      lectureId: "cs-ch-1",
      type: "mcq",
      sourceBadge: "doctor",
      question:
        "What is the typical size of `int` and `double` respectively on standard 64-bit compilers used in CS 101 labs?",
      options: [
        "4 bytes and 8 bytes",
        "2 bytes and 4 bytes",
        "8 bytes and 8 bytes",
        "4 bytes and 4 bytes",
      ],
      correctAnswerText: "4 bytes and 8 bytes",
      hintAr: "النوع int يشغل عادةً 32 بت (4 بايت) و double يشغل 64 بت (8 بايت).",
      explanation:
        "Under both LP64 (macOS/Linux) and LLP64 (Windows 64-bit), `sizeof(int)` is 4 bytes and `sizeof(double)` is 8 bytes.",
      conflictNote:
        "Note for exams: `sizeof(long)` differs across platforms (4 bytes on Windows 64-bit vs. 8 bytes on Linux/macOS), whereas `int` (4B) and `double` (8B) stay consistent.",
    },
    {
      id: "CS-010",
      subjectId: "cs-101",
      lectureId: "cs-ch-2",
      type: "mcq",
      sourceBadge: "doctor",
      question: "What does the following program output?",
      code: `void bump(int x, int& y) {\n    x += 5;\n    y += 5;\n}\nint main() {\n    int a = 10, b = 10;\n    bump(a, b);\n    cout << a << " " << b;\n}`,
      options: ["10 15", "15 15", "15 10", "10 10"],
      correctAnswerText: "10 15",
      hintAr: "المعامل x مُمرّر بالقيمة (نسخة)، بينما y مُمرّر بالمرجع (&) فيعدّل المتغير الأصلي.",
      explanation:
        "`x` is passed by value, so changes to `x` do not affect `a`. `y` is passed by reference (`int&`), so `y += 5` directly updates `b` to `15`.",
    },
    {
      id: "CS-011",
      subjectId: "cs-101",
      lectureId: "cs-ch-2",
      type: "mcq",
      sourceBadge: "past-exam",
      question: "What is the exact output of this pointer tracing snippet?",
      code: `int nums[3] = {10, 20, 30};\nint* p = nums;\n*(p + 1) = 99;\ncout << *p << " " << nums[1] << " " << *(p + 2);`,
      options: ["10 99 30", "99 20 30", "10 20 99", "10 21 30"],
      correctAnswerText: "10 99 30",
      hintAr: "التعبير *(p + 1) يكافئ تمامًا nums[1].",
      explanation:
        "`p` points to `nums[0]`. `*(p + 1) = 99` updates `nums[1]` to 99. Therefore `*p` is 10, `nums[1]` is 99, and `*(p + 2)` is 30.",
    },
    {
      id: "CS-012",
      subjectId: "cs-101",
      lectureId: "cs-ch-2",
      type: "tf",
      sourceBadge: "doctor",
      question:
        "When a C-style array (`int arr[]`) is passed to a function in C++, the function receives a full independent copy of all array elements.",
      options: ["True", "False"],
      correctAnswerText: "False",
      hintAr: "المصفوفات تتحول تلقائيًا إلى مؤشر لأول عنصر عند تمريرها للدوال.",
      explanation:
        "C-style arrays decay to a pointer to their first element when passed to a function, so modifying `arr[i]` mutates the caller's array directly.",
    },
    {
      id: "CS-013",
      subjectId: "cs-101",
      lectureId: "cs-ch-2",
      type: "mcq",
      sourceBadge: "doctor",
      question:
        "In the declaration `int* a, b;`, what are the exact types of `a` and `b`?",
      options: [
        "`a` is `int*` and `b` is `int`",
        "Both `a` and `b` are `int*`",
        "`a` is `int` and `b` is `int*`",
        "Syntax error",
      ],
      correctAnswerText: "`a` is `int*` and `b` is `int`",
      hintAr: "علامة المؤشر * ترتبط باسم المتغير الذي يليها مباشرةً وليس بالنوع للسطر كله.",
      explanation:
        "In C++ declarator syntax, `*` binds to the declarator `a` only. To declare two pointers on one line, you must write `int *a, *b;`.",
    },
    {
      id: "CS-014",
      subjectId: "cs-101",
      lectureId: "cs-ch-2",
      type: "mcq",
      sourceBadge: "past-exam",
      question:
        "If `int* p` holds address `0x1000` and `sizeof(int)` is 4 bytes, what address does `p + 3` evaluate to?",
      options: ["0x100C", "0x1003", "0x1004", "0x1012"],
      correctAnswerText: "0x100C",
      hintAr: "حسابات المؤشرات تضرب الإزاحة في حجم النوع: 3 × 4 = 12 بايت (0xC بالست عشري).",
      explanation:
        "Pointer arithmetic scales by `sizeof(int)`: `0x1000 + 3 * 4 = 0x1000 + 12 = 0x100C`.",
    },
    {
      id: "CS-015",
      subjectId: "cs-101",
      lectureId: "cs-ch-2",
      type: "mcq",
      sourceBadge: "ai-practice",
      question:
        "Which expression increments the integer value pointed to by `p`, rather than moving the pointer `p` itself?",
      options: ["(*p)++", "*p++", "*(p++)", "p++"],
      correctAnswerText: "(*p)++",
      hintAr: "أولوية ++ اللاحقة أعلى من *، لذلك نحتاج أقواسًا حول (*p).",
      explanation:
        "Postfix `++` has higher precedence than unary `*`, so `*p++` increments the pointer. Parentheses in `(*p)++` dereference first, then increment the pointed value.",
    },
    {
      id: "CS-016",
      subjectId: "cs-101",
      lectureId: "cs-ch-2",
      type: "tf",
      sourceBadge: "doctor",
      question:
        "Passing a literal value such as `5` to a function expecting a non-const reference parameter (`int& x`) compiles without error.",
      options: ["True", "False"],
      correctAnswerText: "False",
      hintAr: "المرجع غير الثابت (int&) يحتاج متغيرًا له عنوان في الذاكرة ولا يقبل قيمة ثابتة مباشرة.",
      explanation:
        "A non-const lvalue reference (`int&`) cannot bind to a temporary literal rvalue like `5`. Only `const int&` can bind to a literal.",
    },
    {
      id: "CS-017",
      subjectId: "cs-101",
      lectureId: "cs-ch-2",
      type: "mcq",
      sourceBadge: "past-exam",
      question:
        "How many visible characters can a null-terminated C-string `char name[6]` safely hold at most?",
      options: ["5", "6", "4", "7"],
      correctAnswerText: "5",
      hintAr: "لا تنسَ حجز خانة واحدة في النهاية لحرف النهاية الصفري '\\0'.",
      explanation:
        "One byte must be reserved for the terminating null character `'\\0'`, leaving `6 - 1 = 5` visible characters.",
    },
    {
      id: "CS-018",
      subjectId: "cs-101",
      lectureId: "cs-ch-2",
      type: "tf",
      sourceBadge: "ai-practice",
      question:
        "In C++, for any array `arr` and valid index `i`, the expression `*(arr + i)` accesses the exact same element as `arr[i]`.",
      options: ["True", "False"],
      correctAnswerText: "True",
      hintAr: "الفهرسة باستخدام الأقواس المربعة في C++ مُعرّفة أصلًا بدلالة جمع المؤشر.",
      explanation:
        "By the C++ language standard, `arr[i]` is defined as `*(arr + i)`.",
    },
  ],
  practicalProblems: [
    {
      id: "prac-divisible",
      subjectId: "cs-101",
      title: "Divisible Numbers",
      topic: "Loops",
      expected: true,
      brief:
        "Read an integer N and print all positive integers from 1 to N that are divisible by 3, separated by single spaces.",
      ioContract:
        "Input: A single integer N (1 <= N <= 1000)\nOutput: Space-separated integers divisible by 3 in ascending order.",
      sampleInput: "15",
      sampleOutput: "3 6 9 12 15",
      hint: "Use a `for (int i = 1; i <= n; ++i)` loop and check `if (i % 3 == 0)` before printing `i`.",
      starterCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    for (int i = 1; i <= n; ++i) {
        if (i % 3 == 0) {
            cout << i << " ";
        }
    }
    cout << endl;
    return 0;
}`,
      requiredPatterns: ["for|while", "%\\s*3", "cout"],
    },
    {
      id: "prac-even-odd-sum",
      subjectId: "cs-101",
      title: "Even & Odd Sum",
      topic: "Loops",
      expected: true,
      brief:
        "Read an integer N followed by N integers. Compute and print the sum of even values and the sum of odd values on separate lines.",
      ioContract:
        "Input: Integer N, then N integers.\nOutput: Line 1 = Even sum, Line 2 = Odd sum.",
      sampleInput: "5\n2 7 4 9 6",
      sampleOutput: "12\n16",
      hint: "Initialize `int evenSum = 0, oddSum = 0;`. Inside the loop, test `x % 2 == 0` to accumulate into the matching sum.",
      starterCode: `#include <iostream>
using namespace std;

int main() {
    int n, x;
    cin >> n;
    int evenSum = 0, oddSum = 0;
    for (int i = 0; i < n; ++i) {
        cin >> x;
        if (x % 2 == 0) evenSum += x;
        else oddSum += x;
    }
    cout << evenSum << "\\n" << oddSum << endl;
    return 0;
}`,
      requiredPatterns: ["%\\s*2", "for|while", "cout"],
    },
    {
      id: "prac-triangle",
      subjectId: "cs-101",
      title: "Triangle Pattern",
      topic: "Patterns",
      expected: false,
      brief:
        "Read a positive integer H and print a right-angled triangle of `*` characters with H rows, where row i contains i stars.",
      ioContract:
        "Input: Integer H (1 <= H <= 20)\nOutput: H lines forming a left-aligned star triangle.",
      sampleInput: "4",
      sampleOutput: "*\n**\n***\n****",
      hint: "Use an outer loop for rows `r = 1..h` and an inner loop printing `r` asterisks followed by `\\n`.",
      starterCode: `#include <iostream>
using namespace std;

int main() {
    int h;
    cin >> h;
    for (int r = 1; r <= h; ++r) {
        for (int c = 1; c <= r; ++c) {
            cout << '*';
        }
        cout << '\\n';
    }
    return 0;
}`,
      requiredPatterns: ["for", "\\*", "cout"],
    },
    {
      id: "prac-array-minmax",
      subjectId: "cs-101",
      title: "Array Min & Max",
      topic: "Arrays",
      expected: true,
      brief:
        "Read N integers into an array and print the minimum value followed by the maximum value separated by a single space.",
      ioContract:
        "Input: Integer N (1 <= N <= 100), followed by N integers.\nOutput: Two integers: minVal maxVal.",
      sampleInput: "5\n14 -3 27 8 0",
      sampleOutput: "-3 27",
      hint: "Initialize both `minVal` and `maxVal` to `arr[0]` (never to `0`, which breaks when all inputs are negative!).",
      starterCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int arr[100];
    for (int i = 0; i < n; ++i) cin >> arr[i];

    int minVal = arr[0], maxVal = arr[0];
    for (int i = 1; i < n; ++i) {
        if (arr[i] < minVal) minVal = arr[i];
        if (arr[i] > maxVal) maxVal = arr[i];
    }
    cout << minVal << " " << maxVal << endl;
    return 0;
}`,
      requiredPatterns: ["\\[", "for", "cout"],
    },
  ],
};
