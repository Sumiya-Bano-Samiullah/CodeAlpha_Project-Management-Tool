create database if not exists project_management_db;
use project_management_db;

-- 1. users table
create table users (
    user_id int auto_increment primary key,
    user_name varchar(100) not null,
    user_email varchar(150) not null unique,
    user_password varchar(255) not null,
    user_avatar_url varchar(255) default null,
    user_created_at timestamp default current_timestamp
);

-- 2. projects table
create table projects (
    project_id int auto_increment primary key,
    project_title varchar(150) not null,
    project_description text,
    project_owner_id int not null,
    project_created_at timestamp default current_timestamp,
    foreign key (project_owner_id) references users(user_id) on delete cascade
);

-- 3. project_members table
create table project_members (
    member_id int auto_increment primary key,
    member_project_id int not null,
    member_user_id int not null,
    member_role enum('admin', 'member') default 'member',
    member_joined_at timestamp default current_timestamp,
    unique key unique_member (member_project_id, member_user_id),
    foreign key (member_project_id) references projects(project_id) on delete cascade,
    foreign key (member_user_id) references users(user_id) on delete cascade
);

-- 4. tasks table
create table tasks (
    task_id int auto_increment primary key,
    task_project_id int not null,
    task_title varchar(200) not null,
    task_description text,
    task_status enum('todo', 'in_progress', 'done') default 'todo',
    task_priority enum('low', 'medium', 'high') default 'medium',
    task_assigned_to int default null,
    task_created_by int not null,
    task_due_date date default null,
    task_created_at timestamp default current_timestamp,
    foreign key (task_project_id) references projects(project_id) on delete cascade,
    foreign key (task_assigned_to) references users(user_id) on delete set null,
    foreign key (task_created_by) references users(user_id) on delete cascade
);

-- 5. comments table
create table comments (
    comment_id int auto_increment primary key,
    comment_task_id int not null,
    comment_user_id int not null,
    comment_message text not null,
    comment_created_at timestamp default current_timestamp,
    foreign key (comment_task_id) references tasks(task_id) on delete cascade,
    foreign key (comment_user_id) references users(user_id) on delete cascade
);

-- 6. notifications table
create table notifications (
    notification_id int auto_increment primary key,
    notification_user_id int not null,
    notification_message varchar(255) not null,
    notification_is_read boolean default false,
    notification_created_at timestamp default current_timestamp,
    foreign key (notification_user_id) references users(user_id) on delete cascade
);
