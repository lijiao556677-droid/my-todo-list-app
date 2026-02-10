// 全局变量
const taskList = document.getElementById('task-list');
const newTaskInput = document.getElementById('new-task');
const addBtn = document.getElementById('add-btn');

// 番茄钟全局变量
const timerElement = document.getElementById('timer');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');
const workTimeInput = document.getElementById('work-time');
const breakTimeInput = document.getElementById('break-time');
const completedPomodorosElement = document.getElementById('completed-pomodoros');

let timerInterval;
let remainingTime = 25 * 60; // 默认25分钟
let isRunning = false;
let isWorkTime = true;
let completedPomodoros = 0;
let workTime = 25;
let breakTime = 5;

// 任务数组
let tasks = [];

// 初始化
function init() {
    // 从本地存储加载任务
    loadTasks();
    // 渲染任务列表
    renderTasks();
    // 绑定事件
    bindEvents();
    // 初始化番茄钟
    initPomodoro();
    // 请求通知权限
    requestNotificationPermission();
}

// 绑定事件
function bindEvents() {
    // 添加任务按钮点击事件
    addBtn.addEventListener('click', addTask);
    // 回车键添加任务
    newTaskInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            addTask();
        }
    });
}

// 添加任务
function addTask() {
    const taskText = newTaskInput.value.trim();
    if (taskText) {
        const task = {
            id: Date.now().toString(),
            text: taskText,
            completed: false
        };
        tasks.push(task);
        saveTasks();
        renderTasks();
        newTaskInput.value = '';
    }
}

// 渲染任务列表
function renderTasks() {
    taskList.innerHTML = '';
    tasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.innerHTML = `
            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} data-id="${task.id}">
            <span class="task-text">${task.text}</span>
            <button class="delete-btn" data-id="${task.id}">删除</button>
        `;
        taskList.appendChild(li);
    });
    
    // 绑定任务项事件
    bindTaskEvents();
}

// 绑定任务项事件
function bindTaskEvents() {
    // 勾选完成事件
    document.querySelectorAll('.task-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const taskId = this.dataset.id;
            toggleTaskCompletion(taskId);
        });
    });
    
    // 删除任务事件
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const taskId = this.dataset.id;
            deleteTask(taskId);
        });
    });
}

// 切换任务完成状态
function toggleTaskCompletion(taskId) {
    tasks = tasks.map(task => {
        if (task.id === taskId) {
            const updatedTask = { ...task, completed: !task.completed };
            // 如果任务被标记为完成，显示提醒
            if (updatedTask.completed) {
                showNotification('任务完成！', `恭喜你完成了任务：${updatedTask.text}`, 'success');
                // 发送系统通知
                sendSystemNotification('任务完成！', `恭喜你完成了任务：${updatedTask.text}`);
                // 检查是否所有任务都已完成
                checkAllTasksCompleted();
            }
            return updatedTask;
        }
        return task;
    });
    saveTasks();
    renderTasks();
}

// 删除任务
function deleteTask(taskId) {
    tasks = tasks.filter(task => task.id !== taskId);
    saveTasks();
    renderTasks();
}

// 保存任务到本地存储
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// 从本地存储加载任务
function loadTasks() {
    const storedTasks = localStorage.getItem('tasks');
    if (storedTasks) {
        tasks = JSON.parse(storedTasks);
    }
}

// 初始化应用
init();

// 番茄钟相关函数

// 初始化番茄钟
function initPomodoro() {
    // 从本地存储加载番茄钟设置
    loadPomodoroSettings();
    // 更新计时器显示
    updateTimer();
    // 更新完成的番茄数显示
    updateCompletedPomodoros();
    // 绑定番茄钟事件
    bindPomodoroEvents();
}

// 绑定番茄钟事件
function bindPomodoroEvents() {
    // 开始按钮点击事件
    startBtn.addEventListener('click', startTimer);
    // 暂停按钮点击事件
    pauseBtn.addEventListener('click', pauseTimer);
    // 重置按钮点击事件
    resetBtn.addEventListener('click', resetTimer);
    // 工作时间输入变化事件
    workTimeInput.addEventListener('change', function() {
        workTime = parseInt(this.value);
        if (!isRunning) {
            remainingTime = isWorkTime ? workTime * 60 : remainingTime;
            updateTimer();
        }
        savePomodoroSettings();
    });
    // 休息时间输入变化事件
    breakTimeInput.addEventListener('change', function() {
        breakTime = parseInt(this.value);
        if (!isRunning) {
            remainingTime = !isWorkTime ? breakTime * 60 : remainingTime;
            updateTimer();
        }
        savePomodoroSettings();
    });
}

// 开始计时器
function startTimer() {
    if (!isRunning) {
        isRunning = true;
        timerInterval = setInterval(function() {
            remainingTime--;
            updateTimer();
            
            if (remainingTime <= 0) {
                clearInterval(timerInterval);
                isRunning = false;
                
                // 完成一个番茄
                if (isWorkTime) {
                    completedPomodoros++;
                    updateCompletedPomodoros();
                    savePomodoroSettings();
                }
                
                // 切换模式
                switchMode();
            }
        }, 1000);
    }
}

// 暂停计时器
function pauseTimer() {
    if (isRunning) {
        isRunning = false;
        clearInterval(timerInterval);
    }
}

// 重置计时器
function resetTimer() {
    isRunning = false;
    clearInterval(timerInterval);
    remainingTime = isWorkTime ? workTime * 60 : breakTime * 60;
    updateTimer();
}

// 更新计时器显示
function updateTimer() {
    timerElement.textContent = formatTime(remainingTime);
}

// 格式化时间
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// 切换工作/休息模式
function switchMode() {
    isWorkTime = !isWorkTime;
    remainingTime = isWorkTime ? workTime * 60 : breakTime * 60;
    updateTimer();
    
    // 播放提示音（如果需要）
    // const audio = new Audio('notification.mp3');
    // audio.play();
    
    // 显示更明显的通知
    if (isWorkTime) {
        showNotification('⏰ 开始工作！', '休息时间结束，让我们开始专注工作吧！', 'info');
        // 发送系统通知
        sendSystemNotification('⏰ 开始工作！', '休息时间结束，让我们开始专注工作吧！');
    } else {
        showNotification('😴 开始休息！', '工作时间结束，好好休息一下吧！', 'warning');
        // 发送系统通知
        sendSystemNotification('😴 开始休息！', '工作时间结束，好好休息一下吧！');
    }
}

// 更新完成的番茄数显示
function updateCompletedPomodoros() {
    completedPomodorosElement.textContent = completedPomodoros;
}

// 从本地存储加载番茄钟设置
function loadPomodoroSettings() {
    const settings = localStorage.getItem('pomodoroSettings');
    if (settings) {
        const parsedSettings = JSON.parse(settings);
        workTime = parsedSettings.workTime || 25;
        breakTime = parsedSettings.breakTime || 5;
        completedPomodoros = parsedSettings.completedPomodoros || 0;
        
        // 检查是否是新的一天
        const lastDate = parsedSettings.lastDate;
        const today = new Date().toDateString();
        if (lastDate !== today) {
            completedPomodoros = 0;
        }
        
        // 更新输入框值
        workTimeInput.value = workTime;
        breakTimeInput.value = breakTime;
    }
    // 更新剩余时间
    remainingTime = isWorkTime ? workTime * 60 : breakTime * 60;
}

// 保存番茄钟设置到本地存储
function savePomodoroSettings() {
    const settings = {
        workTime,
        breakTime,
        completedPomodoros,
        lastDate: new Date().toDateString()
    };
    localStorage.setItem('pomodoroSettings', JSON.stringify(settings));
}

// 请求通知权限
function requestNotificationPermission() {
    if ('Notification' in window) {
        Notification.requestPermission().then(function(permission) {
            console.log('通知权限状态:', permission);
        });
    }
}

// 发送系统通知
function sendSystemNotification(title, message, icon = 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=todo%20list%20icon%20simple%20blue&image_size=square') {
    if ('Notification' in window && Notification.permission === 'granted') {
        try {
            new Notification(title, {
                body: message,
                icon: icon,
                badge: icon,
                vibrate: [200, 100, 200],
                requireInteraction: true
            });
        } catch (error) {
            console.error('发送系统通知失败:', error);
        }
    }
}

// 显示通知
function showNotification(title, message, type = 'info') {
    // 创建通知元素
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <h3>${title}</h3>
            <p>${message}</p>
        </div>
        <button class="notification-close">×</button>
    `;
    
    // 添加到页面
    document.body.appendChild(notification);
    
    // 添加动画效果
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // 关闭按钮事件
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        notification.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    });
    
    // 自动关闭
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            if (document.body.contains(notification)) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

// 检查是否所有任务都已完成
function checkAllTasksCompleted() {
    if (tasks.length > 0 && tasks.every(task => task.completed)) {
        showNotification('🎉 全部完成！', '恭喜你完成了所有任务！', 'success');
        // 发送系统通知
        sendSystemNotification('🎉 全部完成！', '恭喜你完成了所有任务！');
    }
}